import { readJson } from './files.mjs';

const DEFAULT_POLICY = Object.freeze({
  hillSize: 20,
  roundsPerPairing: 100,
  maxWarriorSourceBytes: 20000,
  maxWarriorsPerOwner: 5,
  maxSubmissionsPerOwnerDay: 20
});

/** Reads the hill's limits. These come from the code branch, not the one holding results. */
export function readPostalPolicy(file) {
  const policy = { ...DEFAULT_POLICY, ...readJson(file, {}) };
  for (const key of Object.keys(DEFAULT_POLICY)) {
    if (!Number.isInteger(policy[key]) || policy[key] < 1) throw new Error(`${file}: ${key} must be a positive integer.`);
  }
  return policy;
}
