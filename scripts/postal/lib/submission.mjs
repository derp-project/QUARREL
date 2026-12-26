import { sha256Hex } from './files.mjs';
import { isSameWarrior } from '../../../src/ranked/hill.js';
import { checkWarrior, sourceFromIssue } from '../../../src/ranked/submission.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Decides whether an issue becomes a challenger. Everything in its body is untrusted; who sent it
 * comes from GitHub.
 * @param {object} issue Issue from the GitHub API
 * @param {{ hill: object, admitted: object[], sourceOf: (entry: object) => string, policy: object, now: Date }} state
 * @returns {{ errors: string[] } | { errors: [], warrior: object, source: string }}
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
  if (errors.length > 0) return { errors };

  const warrior = { issue: issue.number, ownerId, ownerLogin, warriorId, name, sourceSha256: sha256Hex(source) };
  const twin = hill.entries.find((entry) => checkWarrior(sourceOf(entry), limits).program === program);
  if (twin) return { errors: [`The same program is already on the hill as ${twin.ownerLogin}/${twin.warriorId}.`] };

  const others = hill.entries.filter((entry) => entry.ownerId === ownerId && !isSameWarrior(entry, warrior));
  if (others.length >= policy.maxWarriorsPerOwner) {
    const names = others.map((entry) => entry.warriorId).join(', ');
    return {
      errors: [`You already have ${others.length} warriors on the hill (${names}). Reuse one of those names to replace it.`]
    };
  }
  return { errors: [], warrior, source };
}
