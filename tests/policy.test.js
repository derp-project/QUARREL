import test from 'node:test';
import assert from 'node:assert/strict';
import { readPostalPolicy } from '../scripts/postal/lib/policy.mjs';

test('readPostalPolicy provides expected numeric constraints', () => {
  const policy = readPostalPolicy();
  assert.ok(Number.isInteger(policy.maxWarriorSourceBytes));
  assert.ok(Number.isInteger(policy.maxWarriorsPerOwner));
  assert.ok(Number.isInteger(policy.maxQueueSize));
  assert.ok(Number.isInteger(policy.maxScheduledMatchesPerRun));
  assert.ok(Number.isInteger(policy.maxPendingPerRequesterDay));
  assert.ok(policy.maxWarriorSourceBytes > 0);
  assert.ok(policy.maxQueueSize > 0);
});
