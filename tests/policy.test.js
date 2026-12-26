import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readPostalPolicy } from '../scripts/postal/lib/policy.mjs';

test('the hill has usable limits, with defaults for a missing file', () => {
  const policy = readPostalPolicy('ladder/policy.json');
  assert.deepEqual(policy, readPostalPolicy('no/such/file.json'));
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync('ladder/policy.json', 'utf8'))), Object.keys(policy));
});
