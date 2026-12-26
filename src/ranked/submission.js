import { compileWarrior } from '../mars-vm/trace.js';
import { RANKED_RULESET } from '../simulator/rulesets.js';

const MAX_NAME_LENGTH = 40;
/** The field label in .github/ISSUE_TEMPLATE/warrior.yml, which becomes a heading in the issue. */
export const SOURCE_HEADING = '### Warrior source';

const cleanName = (text) => text.replace(/[^\x20-\x7e]/g, '').trim().slice(0, MAX_NAME_LENGTH);

/** Finds the warrior's name on its `;name` line, as pMARS and KOTH.org do. */
export function warriorName(source) {
  const [, name = ''] = /^[ \t]*;[ \t]*name[ \t]+(.+)$/im.exec(source) ?? [];
  return cleanName(name);
}

/**
 * Finds the player's own warriors to retire first, named on `;kill` lines as on KOTH.org and SAL. Only
 * the comments above the code count, so remarks further down can't retire anything.
 * @returns {{ all: boolean, names: string[] }} `all` for a `;kill` without a name
 */
export function warriorKills(source) {
  const lines = source.split(/\r\n|\r|\n/);
  const codeStart = lines.findIndex((line) => line.trim() && !line.trim().startsWith(';'));
  const header = codeStart < 0 ? lines : lines.slice(0, codeStart);
  const kills = header.map((line) => /^\s*;kill(?:\s+(.*))?$/i.exec(line)).filter(Boolean);
  const names = kills.map(([, name = '']) => name.trim());
  return { all: names.includes(''), names: [...new Set(names.filter(Boolean).map(cleanName))] };
}

/** Turns a name into the part of a warrior's identity that is safe in paths and Markdown. */
export function warriorIdFor(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Checks a warrior against the ranked rules. `program` identifies what it does, ignoring comments and labels. */
export function checkWarrior(source, { maxSourceBytes }) {
  const bytes = new TextEncoder().encode(source).length;
  if (bytes > maxSourceBytes) return { errors: [`The source is ${bytes} bytes; the limit is ${maxSourceBytes}.`] };
  const name = warriorName(source);
  const warriorId = warriorIdFor(name);
  if (!warriorId) return { errors: ['Add a line such as ";name My Warrior", using at least one letter or digit.'] };
  const { errors, origin, instructions } = compileWarrior({ name, source }, RANKED_RULESET.settings);
  return { errors, name, warriorId, program: JSON.stringify([origin, instructions]) };
}

/** Reads the warrior out of an issue made with the form, or returns null for any other issue. */
export function sourceFromIssue(body) {
  const text = String(body ?? '').replace(/\r\n?/g, '\n');
  const start = text.indexOf(SOURCE_HEADING);
  if (start < 0) return null;
  const section = text.slice(start + SOURCE_HEADING.length);
  const opening = /^(`{3,}|~{3,})[^\n]*\n/m.exec(section);
  if (!opening) return section.trim();
  const code = section.slice(opening.index + opening[0].length);
  const end = code.split('\n').findIndex((line) => line.trimEnd() === opening[1]);
  return end < 0 ? code : code.split('\n').slice(0, end).join('\n');
}
