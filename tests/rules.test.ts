import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { defaultConfig, lint } from '../src/lint.js';
import { repo, run } from './helpers.js';

const lines = (n: number) => Array.from({ length: n }, (_, i) => `- rule ${i}`).join('\n') + '\n';

describe('too-long', () => {
  it('warns when CLAUDE.md passes 200 lines', () => {
    expect(run({ 'CLAUDE.md': lines(200) }, 'too-long')).toEqual([]);
    expect(run({ 'CLAUDE.md': lines(201) }, 'too-long')[0].message).toMatch(/^201 lines/);
  });

  it('warns when AGENTS.md passes the Codex byte limit', () => {
    const big = 'x'.repeat(40_000);
    expect(run({ 'AGENTS.md': big }, 'too-long')[0].message).toContain('Codex');
  });

  it('warns when Copilot instructions pass 4,000 characters', () => {
    expect(run({ '.github/copilot-instructions.md': 'y'.repeat(4_001) }, 'too-long')[0].message).toContain('4,000');
  });

  it('respects limits from the config', () => {
    const config = { limits: { ...defaultConfig().limits, claudeLines: 10 } };
    expect(run({ 'CLAUDE.md': lines(11) }, 'too-long', config)).toHaveLength(1);
  });
});

describe('package-manager', () => {
  it('flags commands for a manager the lockfile does not use', () => {
    const found = run(
      { 'pnpm-lock.yaml': '', 'CLAUDE.md': 'Install with pnpm install.\nThen npm run dev.\nNever use npm install here.' },
      'package-manager'
    );
    expect(found.map((f) => [f.line, f.message])).toEqual([[2, 'Uses npm, but the repo has pnpm-lock.yaml, so it is a pnpm project.']]);
  });

  it('allows npx in a pnpm project', () => {
    expect(run({ 'pnpm-lock.yaml': '', 'AGENTS.md': 'Run npx prettier --write .' }, 'package-manager')).toEqual([]);
  });

  it('flags files that disagree when there is no lockfile', () => {
    const found = run({ 'CLAUDE.md': 'yarn install', 'AGENTS.md': 'npm install' }, 'package-manager');
    expect(found).toHaveLength(2);
    expect(found[0].message).toContain('no lockfile');
  });
});

describe('conflict', () => {
  it('finds always and never about the same thing across files', () => {
    const found = run({ 'CLAUDE.md': 'Always use `Vitest` for tests.', 'AGENTS.md': '# Rules\nNever use vitest; we use Jest.' }, 'conflict');
    expect(found.map((f) => [f.file, f.line, f.message])).toEqual([
      ['AGENTS.md', 2, '"Never use vitest" conflicts with "Always use Vitest" at CLAUDE.md:1.'],
    ]);
  });

  it('stays quiet when rules agree', () => {
    expect(run({ 'CLAUDE.md': 'Always use pnpm. Avoid any.', 'AGENTS.md': 'Never use npm. Do not use the default export.' }, 'conflict')).toEqual([]);
  });
});

describe('unlinked-agents-md', () => {
  it('warns when CLAUDE.md ignores the AGENTS.md next to it', () => {
    expect(run({ 'CLAUDE.md': '# Claude', 'AGENTS.md': '# Agents' }, 'unlinked-agents-md')).toHaveLength(1);
  });

  it('is happy once CLAUDE.md imports it', () => {
    expect(run({ 'CLAUDE.md': '@AGENTS.md', 'AGENTS.md': '# Agents' }, 'unlinked-agents-md')).toEqual([]);
  });
});

describe('empty-file', () => {
  it('flags an empty file and a Cursor rule with only front matter', () => {
    const found = run({ 'AGENTS.md': '  \n', '.cursor/rules/a.mdc': '---\nalwaysApply: true\n---\n' }, 'empty-file');
    expect(found).toHaveLength(2);
  });
});

describe('local-committed', () => {
  it('flags CLAUDE.local.md when git tracks it', () => {
    const root = repo({ 'CLAUDE.local.md': 'my notes', 'CLAUDE.md': '# Shared' });
    const git = (...args: string[]) => execFileSync('git', args, { cwd: root, stdio: 'ignore' });
    git('init', '-q');
    expect(lint(root).findings.filter((f) => f.rule === 'local-committed')).toEqual([]);
    git('add', 'CLAUDE.local.md');
    expect(lint(root).findings.filter((f) => f.rule === 'local-committed')).toHaveLength(1);
  });
});

describe('suppression and config', () => {
  it('skips the next line after a disable comment', () => {
    const text = '<!-- agent-rules-lint-disable-next-line missing-path -->\nSee `src/planned.ts`.\nSee `src/other.ts`.';
    expect(run({ 'src/x.ts': '', 'CLAUDE.md': text }, 'missing-path').map((f) => f.line)).toEqual([3]);
  });

  it('skips a rule for the whole file', () => {
    const text = '<!-- agent-rules-lint-disable missing-path -->\nSee `src/a.ts` and `src/b.ts`.';
    expect(run({ 'src/x.ts': '', 'AGENTS.md': text }, 'missing-path')).toEqual([]);
  });

  it('turns rules off or up from .agent-rules-lint.json', () => {
    const root = repo({
      'src/x.ts': '',
      'CLAUDE.md': 'See `src/gone.ts`.\n' + lines(250),
      '.agent-rules-lint.json': JSON.stringify({ rules: { 'too-long': 'off', 'missing-path': 'error' } }),
    });
    const found = lint(root).findings;
    expect(found.map((f) => [f.rule, f.severity])).toEqual([['missing-path', 'error']]);
  });

  it('rejects an unknown rule in the config', () => {
    const root = repo({ 'CLAUDE.md': '', '.agent-rules-lint.json': '{"rules":{"nope":"off"}}' });
    expect(() => lint(root)).toThrow(/unknown rule "nope"/);
  });
});
