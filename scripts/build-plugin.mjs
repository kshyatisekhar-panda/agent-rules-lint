// Copy the compiled CLI from dist/ into plugin/dist/ as .mjs files, so the Claude Code plugin
// runs on its own without a package.json, and keep plugin.json on the package version.
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'dist');
const to = join(root, 'plugins', 'agent-rules-lint-auto', 'dist');

rmSync(to, { recursive: true, force: true });

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

let count = 0;
for (const file of walk(from)) {
  if (!file.endsWith('.js')) continue;
  const out = join(to, relative(from, file)).replace(/\.js$/, '.mjs');
  const code = readFileSync(file, 'utf8').replace(/(from\s+['"]\.{1,2}\/[^'"]+)\.js(['"])/g, '$1.mjs$2');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, code);
  count++;
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const manifestPath = join(root, 'plugins', 'agent-rules-lint-auto', '.claude-plugin', 'plugin.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
if (manifest.version !== pkg.version) {
  manifest.version = pkg.version;
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

console.log(`plugin: ${count} files copied, version ${pkg.version}`);
