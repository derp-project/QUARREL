import fs from 'node:fs';
import path from 'node:path';
import { validateWarriorSubmission } from '../../src/contracts/v1/validators.js';

const ROOT = process.cwd();
const WARRIORS_DIR = path.join(ROOT, 'warriors');

function walkJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkJsonFiles(full));
      continue;
    }
    if (!entry.isFile()) continue;
    if (entry.name === '.gitkeep') continue;
    if (entry.name.endsWith('.json')) files.push(full);
  }
  return files;
}

function main() {
  const jsonFiles = walkJsonFiles(WARRIORS_DIR);
  if (jsonFiles.length === 0) {
    console.log('[postal:validate-warriors] No warrior manifests found. Passing.');
    return;
  }

  const errors = [];
  for (const file of jsonFiles) {
    const text = fs.readFileSync(file, 'utf8');
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      errors.push(`${path.relative(ROOT, file)}: invalid JSON (${error.message})`);
      continue;
    }

    const validation = validateWarriorSubmission(parsed);
    if (!validation.ok) {
      validation.errors.forEach((message) => {
        errors.push(`${path.relative(ROOT, file)}: ${message}`);
      });
      continue;
    }

    const ownerDir = path.dirname(file);
    const redPath = path.join(ownerDir, `${parsed.warrior.warriorId}.red`);
    if (!fs.existsSync(redPath)) {
      errors.push(`${path.relative(ROOT, file)}: missing warrior source file ${path.relative(ROOT, redPath)}`);
    }
  }

  if (errors.length > 0) {
    console.error('[postal:validate-warriors] Validation failed:');
    errors.forEach((entry) => console.error(`- ${entry}`));
    process.exit(1);
  }

  console.log(`[postal:validate-warriors] OK (${jsonFiles.length} manifest files validated).`);
}

main();
