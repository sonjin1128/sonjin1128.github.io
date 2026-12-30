/**
 * Writes llms.txt, the page for AI readers, from the same data as the site.
 * Run after a change in data/profile.js or a caption: node tools/llms.mjs
 * With --check it only says whether llms.txt is up to date.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PROFILE } from '../data/profile.js';
import { FIG_INFO } from '../scripts/figures-info.js';
import { buildLlmsMarkdown } from '../scripts/formatters.js';

const file = new URL('../llms.txt', import.meta.url);
const text = `${buildLlmsMarkdown(PROFILE, FIG_INFO)}\n`;
if (!process.argv.includes('--check')) writeFileSync(file, text);
else if (readFileSync(file, 'utf8') !== text) {
  console.error('llms.txt is older than the site: run node tools/llms.mjs');
  process.exit(1);
}
