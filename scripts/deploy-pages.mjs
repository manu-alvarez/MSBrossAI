#!/usr/bin/env node
// Build the exact two-stage Nominalia release. Upload through the authenticated
// HTTPS File Manager: /www-msbross, first unzip catalog-fichas.zip, then replace
// index.html. No FTP credentials or insecure connections are used.
// The PHP launcher requires a separate private configuration outside the web root; never include it or any private app asset in this archive.
import { readFileSync, statSync, mkdirSync, copyFileSync, unlinkSync, existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '../www');
const out = resolve(process.argv[2] || join(tmpdir(), 'msbross-catalog-release'));
const catalog = JSON.parse(readFileSync(join(web, 'catalogo.json'), 'utf8'));
const paths = catalog.items.map(item => {
  const match = /^\/([a-z0-9-]+)\/$/.exec(item.card.href);
  if (!match) throw new Error('Invalid catalog path: ' + item.card.href);
  return match[1] + '/index.html';
});
if (paths.length !== catalog.cards || new Set(paths).size !== paths.length) {
  throw new Error('Catalog count does not match the unique card routes');
}
const aliases = (catalog.consolidated_aliases || []).map(alias => {
  const match = /^\/([a-z0-9-]+)\/$/.exec(alias.from);
  if (!match) throw new Error('Invalid consolidated route: ' + alias.from);
  return match[1] + '/index.html';
});
const entries = ['catalogo.json', ...paths, ...aliases, 'acceso/index.php', 'acceso/privado/index.php', 'app/edelweiss/index.html'];
if (new Set(entries).size !== entries.length) throw new Error('Duplicate release route');
for (const name of ['index.html', ...entries]) {
  if (!statSync(join(web, name)).isFile()) throw new Error('Missing: ' + name);
}
mkdirSync(out, { recursive: true });
const archive = join(out, 'catalog-fichas.zip');
if (existsSync(archive)) unlinkSync(archive);
const zip = spawnSync('zip', ['-q', archive, ...entries], { cwd: web, stdio: 'inherit' });
if (zip.error || zip.status !== 0) throw new Error('Cannot create ZIP: install zip and retry');
copyFileSync(join(web, 'index.html'), join(out, 'index.html'));
console.log('Prepared ' + entries.length + ' files plus homepage in ' + out);
console.log('Nominalia HTTPS File Manager: www-msbross. Upload and unzip catalog-fichas.zip; verify; then upload index.html last.');
