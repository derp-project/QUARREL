import fs from 'node:fs';
import path from 'node:path';
import { MATCH_LIMITS } from '../../../src/simulator/limits.js';

const ROOT = process.cwd();
const POLICY_PATH = path.join(ROOT, 'ladder', 'policy.json');

const DEFAULT_POLICY = Object.freeze({
  maxWarriorSourceBytes: 20000,
  maxWarriorsPerOwner: 12,
  maxQueueSize: 500,
  maxScheduledMatchesPerRun: 20,
  maxPendingPerRequesterDay: 25,
  ...MATCH_LIMITS
});

export function readPostalPolicy() {
  if (!fs.existsSync(POLICY_PATH)) {
    return { ...DEFAULT_POLICY };
  }
  const parsed = JSON.parse(fs.readFileSync(POLICY_PATH, 'utf8'));
  return {
    ...DEFAULT_POLICY,
    ...parsed
  };
}
