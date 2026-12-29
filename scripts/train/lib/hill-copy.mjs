import fs from 'node:fs';
import path from 'node:path';
import { recordPath } from '../../../src/ranked/hill.js';
import { sha256Hex, writeText } from '../../postal/lib/files.mjs';

const RAW_URL = 'https://raw.githubusercontent.com';

/**
 * Downloads the hill: its standings, and each warrior's source and record. Sources and records never
 * change once published, so they are kept in `cacheDir` and only new ones are fetched.
 */
export async function copyHill({ owner, repo, branch, cacheDir, rawUrl = RAW_URL }) {
  const dir = path.join(cacheDir, owner, repo);

  async function download(ref, file) {
    const url = `${rawUrl}/${[owner, repo, ref, ...file.split('/')].map(encodeURIComponent).join('/')}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${url}`);
    return response.text();
  }

  async function keep(ref, file, savedAs) {
    const saved = path.join(dir, savedAs);
    if (fs.existsSync(saved)) return fs.readFileSync(saved, 'utf8');
    const text = await download(ref, file);
    writeText(saved, text);
    return text;
  }

  const hillFile = path.join(dir, 'hill.json');
  let offline = false;
  let standings;
  try {
    standings = await download(branch, 'hill.json');
  } catch (error) {
    if (!fs.existsSync(hillFile)) throw new Error(`Could not download the hill. ${error.message}`);
    standings = fs.readFileSync(hillFile, 'utf8');
    offline = true;
  }

  const { entries, updatedAt } = JSON.parse(standings);
  const members = await Promise.all(
    entries.map(async (entry) => {
      const [source, record] = await Promise.all([
        keep(entry.commit, entry.path, path.join('sources', `${entry.issue}.red`)),
        keep(branch, recordPath('challenges', entry.issue), path.join('records', `${entry.issue}.json`))
      ]);
      if (sha256Hex(source) !== entry.sourceSha256) {
        throw new Error(`The saved source of ${entry.name} is damaged. Delete ${dir} and try again.`);
      }
      return { entry, source, challenge: JSON.parse(record) };
    })
  );
  // Saved last, so that an interrupted download leaves the previous copy usable.
  writeText(hillFile, standings);
  return { members, updatedAt, offline };
}
