/**
 * The rules for ranked matches, named after the KOTH.org hill they copy: '94 No Pspace, whose
 * settings pMARS ships as config/94nop.opt. The ICWS '94 draft was never ratified, so "standard"
 * here means the draft as pMARS plays it. If these settings change, change the ID too: it is
 * recorded in every match, and pairings are ranked once per ruleset.
 */
export const RANKED_RULESET = Object.freeze({
  id: 'koth-94nop',
  label: "KOTH '94 No Pspace",
  settings: Object.freeze({
    coreSize: 8000,
    maxCycles: 160_000, // Counts single turns: 80,000 cycles for two warriors.
    processLimit: 8000,
    maxLength: 100,
    minDistance: 100,
    instructionSet: 'icws-94',
    instructionProfile: '94nop',
    startPolicy: 'seeded-randomized'
  })
});

/** Returns an error message unless a match spec follows the ranked rules exactly, otherwise null. */
export function rankedRulesError({ rulesetVersion, settings }) {
  const { id, settings: rules } = RANKED_RULESET;
  const problems = Object.keys(rules)
    .filter((key) => settings?.[key] !== rules[key])
    .map((key) => `${key} is ${settings?.[key] ?? 'missing'}, not ${rules[key]}`);
  if (rulesetVersion !== id) problems.unshift(`rulesetVersion is ${rulesetVersion}`);
  return problems.length > 0 ? `Ranked matches must use the ${id} rules: ${problems.join(', ')}.` : null;
}
