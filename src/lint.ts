import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { discover } from './discover.js';
import { rules } from './rules/index.js';
import type { AgentFile, Config, Finding, RuleId } from './types.js';

export const CONFIG_FILE = '.agent-rules-lint.json';

export const defaultConfig = (): Config => ({
  rules: {},
  ignore: [],
  limits: { claudeLines: 200, codexBytes: 32_768, copilotChars: 4_000, maxLines: 500 },
});

/** Read .agent-rules-lint.json from the root, if there is one, on top of the defaults. */
export function loadConfig(root: string): Config {
  const config = defaultConfig();
  const path = join(root, CONFIG_FILE);
  if (!existsSync(path)) return config;
  let json: Partial<Config>;
  try {
    json = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`${CONFIG_FILE} is not valid JSON: ${(err as Error).message}`);
  }
  const known = new Set(rules.map((r) => r.id));
  for (const [id, level] of Object.entries(json.rules ?? {})) {
    if (!known.has(id as RuleId)) throw new Error(`${CONFIG_FILE}: unknown rule "${id}".`);
    if (!['error', 'warn', 'off'].includes(level as string)) throw new Error(`${CONFIG_FILE}: rule "${id}" must be "error", "warn" or "off".`);
  }
  config.rules = { ...json.rules };
  config.ignore = Array.isArray(json.ignore) ? json.ignore : [];
  config.limits = { ...config.limits, ...json.limits };
  return config;
}

const DISABLE = /<!--\s*agent-rules-lint-disable(-next-line)?\b([^>]*?)-->/;

/** Rules switched off for a whole file, or for the line after a comment. */
function suppressed(file: AgentFile, f: Finding): boolean {
  const ruleList = (s: string) => s.split(/[\s,]+/).filter(Boolean);
  const matches = (list: string[]) => list.length === 0 || list.includes(f.rule);
  const prev = file.lines[f.line - 2];
  if (prev) {
    const m = DISABLE.exec(prev);
    if (m?.[1] && matches(ruleList(m[2]))) return true;
  }
  return file.lines.some((l) => {
    const m = DISABLE.exec(l);
    return m && !m[1] && matches(ruleList(m[2]));
  });
}

export interface LintResult {
  root: string;
  files: AgentFile[];
  findings: Finding[];
}

export function lint(rootDir: string, config: Config = loadConfig(resolve(rootDir))): LintResult {
  const root = resolve(rootDir);
  const files = discover(root, config.ignore);
  const byPath = new Map(files.map((f) => [f.path, f]));
  const ctx = { root, files, config };

  const findings: Finding[] = [];
  for (const rule of rules) {
    const level = config.rules[rule.id] ?? rule.severity;
    if (level === 'off') continue;
    for (const raw of rule.check(ctx)) {
      const f: Finding = { ...raw, rule: rule.id, severity: level };
      const file = byPath.get(f.file);
      if (file && suppressed(file, f)) continue;
      findings.push(f);
    }
  }
  findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column);
  return { root, files, findings };
}
