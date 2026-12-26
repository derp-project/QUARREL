import { sha256Hex } from './files.mjs';
import { checkWarrior, sourceFromIssue, warriorIdFor, warriorKills } from '../../../src/ranked/submission.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Finds the entries that `;kill` lines name among the player's own. A warrior may name itself, to replace an older version if there is one. */
function resolveKills(source, own, warriorId) {
  const { all, names } = warriorKills(source);
  const ids = names.map(warriorIdFor);
  const unknown = names.filter((_, index) => ids[index] !== warriorId && !own.some((entry) => entry.warriorId === ids[index]));
  const killed = own.filter((entry) => all || ids.includes(entry.warriorId));
  return { unknown, killed };
}

/**
 * Decides whether an issue becomes a challenger. Everything in its body is untrusted; who sent it
 * comes from GitHub.
 * @param {object} issue Issue from the GitHub API
 * @param {{ hill: object, admitted: object[], sourceOf: (entry: object) => string, policy: object, now: Date }} state
 * @returns {{ errors: string[], needsFix?: boolean } | { errors: [], warrior: object, source: string, kills: object[] }}
 *   `needsFix` when the source itself is at fault
 */
export function reviewSubmission(issue, { hill, admitted, sourceOf, policy, now }) {
  const { id: ownerId, login: ownerLogin, type } = issue.user;
  if (type !== 'User') return { errors: ['Only personal GitHub accounts can submit warriors.'] };

  const recent = admitted.filter((entry) => entry.ownerId === ownerId && now - Date.parse(entry.submittedAt) < DAY_MS);
  if (recent.length >= policy.maxSubmissionsPerOwnerDay) {
    return { errors: [`You can submit ${policy.maxSubmissionsPerOwnerDay} warriors in 24 hours. Try again later.`] };
  }

  const limits = { maxSourceBytes: policy.maxWarriorSourceBytes };
  const source = `${sourceFromIssue(issue.body).trimEnd()}\n`;
  const { errors, name, warriorId, program } = checkWarrior(source, limits);
  if (errors.length > 0) return { errors, needsFix: true };

  const warrior = { issue: issue.number, ownerId, ownerLogin, warriorId, name, sourceSha256: sha256Hex(source) };
  const own = hill.entries.filter((entry) => entry.ownerId === ownerId);
  const { unknown, killed } = resolveKills(source, own, warriorId);
  const ownNames = own.map((entry) => entry.warriorId).join(', ') || 'none';
  if (unknown.length > 0) {
    return { errors: [`";kill ${unknown[0]}" doesn't match a warrior of yours on the hill (${ownNames}).`], needsFix: true };
  }

  const staying = hill.entries.filter((entry) => !killed.includes(entry));
  const twin = staying.find((entry) => checkWarrior(sourceOf(entry), limits).program === program);
  if (twin) return { errors: [`The same program is already on the hill as ${twin.ownerLogin}/${twin.warriorId}.`] };

  const ownStaying = own.filter((entry) => !killed.includes(entry));
  if (ownStaying.some((entry) => entry.warriorId === warriorId)) {
    return {
      errors: [
        `You already have a warrior called ${warriorId} on the hill. Give this one another name, or add the line ";kill ${name}" to retire the old one first.`
      ],
      needsFix: true
    };
  }
  if (ownStaying.length >= policy.maxWarriorsPerOwner) {
    return {
      errors: [
        `You already have ${ownStaying.length} warriors on the hill (${ownNames}), which is the limit. To retire one first, add a line such as ";kill ${ownStaying.at(-1).name}".`
      ],
      needsFix: true
    };
  }
  const kills = killed.map(({ issue: killedIssue, ownerLogin: login, warriorId: id }) => ({ issue: killedIssue, ownerLogin: login, warriorId: id }));
  return { errors: [], warrior, source, kills };
}
