import { countResults } from '../../../src/ranked/hill.js';

const MAX_ERRORS = 10;

const label = ({ ownerLogin, warriorId }) => `\`${ownerLogin}/${warriorId}\``;

/** Explains a rejection. Errors can quote the source, so they go in a code block it can't close. */
export function rejectionReply({ errors, needsFix = false }) {
  const shown = errors.slice(0, MAX_ERRORS).map((error) => error.replace(/`{3,}/g, "'''").slice(0, 300));
  if (errors.length > MAX_ERRORS) shown.push(`...and ${errors.length - MAX_ERRORS} more.`);
  const next = needsFix ? 'Change it and open a new submission. ' : '';
  return `This warrior can't fight yet:\n\n\`\`\`text\n${shown.join('\n')}\n\`\`\`\n\n${next}Nothing on the hill has changed.`;
}

export function verdictReply({ warrior, verdict, pairings, rounds }) {
  // Records from before `;kill` don't have the list.
  const { rank, score, hillCount, dropped, killed = [] } = verdict;
  const lines = [
    rank
      ? `${label(warrior)} is on the hill at **#${rank} of ${hillCount}**, with a score of ${score}.`
      : `${label(warrior)} scored ${score}, which wasn't enough to stay on the hill.`
  ];
  if (killed.length > 0) lines.push(`Retired first, as you asked: ${killed.map(label).join(', ')}.`);
  const others = dropped.filter((entry) => entry.issue !== warrior.issue);
  if (others.length > 0) lines.push(`It pushed off ${others.map(label).join(', ')}.`);
  if (pairings.length === 0) {
    lines.push('Nobody else is on the hill yet, so there was nobody to fight.');
  } else {
    const rows = pairings.map(({ opponent, results }) => {
      const { W, L, D } = countResults(results);
      return `| ${label(opponent)} | ${W} | ${L} | ${D} |`;
    });
    lines.push(`Results over ${rounds} rounds each:\n\n| Opponent | Won | Lost | Drawn |\n| --- | ---: | ---: | ---: |\n${rows.join('\n')}`);
  }
  lines.push(`Battle source pinned at ${warrior.commit}.`);
  return lines.join('\n\n');
}
