import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { defaultConfig, lint } from '../src/lint.js';
import type { Config, RuleId } from '../src/types.js';

/** Write a throwaway repo to a temp folder and return its path. */
export function repo(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'arl-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

/** Findings for one rule, as "file:line message" strings that read well in a failing test. */
export function run(files: Record<string, string>, rule?: RuleId, config: Partial<Config> = {}) {
  const root = repo(files);
  const result = lint(root, { ...defaultConfig(), ...config });
  return result.findings.filter((f) => !rule || f.rule === rule);
}
