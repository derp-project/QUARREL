import fs from 'node:fs';
import path from 'node:path';
import { validateWarriorSubmission } from '../../../src/contracts/v1/validators.js';
import { sha256Hex } from './replay-integrity.mjs';

function listManifests(root) {
  const base = path.join(root, 'warriors');
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
}

function checkWarrior(root, file, policy) {
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    return { errors: [`invalid JSON (${error.message})`] };
  }
  const { ok, errors } = validateWarriorSubmission(manifest);
  if (!ok) return { errors };

  const { author, warrior } = manifest;
  const expected = path.join('warriors', author.login, `${warrior.warriorId}.json`);
  if (path.relative(root, file) !== expected) {
    return { errors: [`manifest belongs at ${expected}`] };
  }
  const sourceFile = file.replace(/\.json$/, '.red');
  if (!fs.existsSync(sourceFile)) {
    return { errors: [`missing warrior source file ${path.relative(root, sourceFile)}`] };
  }
  const source = fs.readFileSync(sourceFile, 'utf8');
  const bytes = Buffer.byteLength(source);
  if (bytes > policy.maxWarriorSourceBytes) {
    return { errors: [`warrior source exceeds maxWarriorSourceBytes (${bytes} > ${policy.maxWarriorSourceBytes})`] };
  }
  if (sha256Hex(source) !== warrior.sourceSha256.toLowerCase()) {
    return { errors: ['sourceSha256 does not match the .red file'] };
  }
  return { errors: [], warrior: { manifest, source } };
}

/** Loads every registered warrior, separating usable ones from problems so one bad file can't stop a run. */
export function loadWarriors(root, policy) {
  const warriors = [];
  const errors = [];
  const ownerCounts = new Map();
  for (const file of listManifests(root)) {
    const checked = checkWarrior(root, file, policy);
    checked.errors.forEach((message) => errors.push(`${path.relative(root, file)}: ${message}`));
    if (!checked.warrior) continue;
    const owner = checked.warrior.manifest.author.login;
    ownerCounts.set(owner, (ownerCounts.get(owner) || 0) + 1);
    if (ownerCounts.get(owner) > policy.maxWarriorsPerOwner) {
      errors.push(`${path.relative(root, file)}: ${owner} exceeds maxWarriorsPerOwner (${policy.maxWarriorsPerOwner})`);
      continue;
    }
    warriors.push(checked.warrior);
  }
  return { warriors, errors };
}
