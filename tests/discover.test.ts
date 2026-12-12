import { describe, expect, it } from 'vitest';
import { discover, globToRegExp, toolFor } from '../src/discover.js';
import { repo } from './helpers.js';

describe('toolFor', () => {
  it.each([
    ['CLAUDE.md', 'Claude Code'],
    ['packages/web/CLAUDE.md', 'Claude Code'],
    ['CLAUDE.local.md', 'Claude Code'],
    ['.claude/rules/testing.md', 'Claude Code'],
    ['AGENTS.md', 'AGENTS.md'],
    ['apps/api/AGENTS.override.md', 'AGENTS.md'],
    ['.github/copilot-instructions.md', 'GitHub Copilot'],
    ['.github/instructions/react.instructions.md', 'GitHub Copilot'],
    ['GEMINI.md', 'Gemini CLI'],
    ['.cursorrules', 'Cursor'],
    ['.cursor/rules/style.mdc', 'Cursor'],
    ['.windsurfrules', 'Windsurf'],
    ['.clinerules', 'Cline'],
    ['.clinerules/db.md', 'Cline'],
  ])('%s is read by %s', (path, tool) => {
    expect(toolFor(path)).toBe(tool);
  });

  it.each(['README.md', 'docs/claude.md', 'src/copilot-instructions.md', '.github/instructions/notes.md'])('%s is not an instruction file', (path) => {
    expect(toolFor(path)).toBeNull();
  });
});

describe('discover', () => {
  it('finds files in subfolders and skips node_modules and build output', () => {
    const root = repo({
      'CLAUDE.md': '# Root',
      'apps/web/AGENTS.md': '# Web',
      'node_modules/pkg/CLAUDE.md': '# Not ours',
      'dist/AGENTS.md': '# Built',
      'README.md': '# Readme',
    });
    expect(discover(root).map((f) => f.path)).toEqual(['CLAUDE.md', 'apps/web/AGENTS.md']);
  });

  it('honours ignore globs', () => {
    const root = repo({ 'CLAUDE.md': 'a', 'examples/demo/CLAUDE.md': 'b', 'legacy/AGENTS.md': 'c' });
    expect(discover(root, ['examples/**', 'legacy']).map((f) => f.path)).toEqual(['CLAUDE.md']);
  });

  it('strips a byte order mark', () => {
    const root = repo({ 'AGENTS.md': '﻿# Title' });
    expect(discover(root)[0].lines[0]).toBe('# Title');
  });
});

describe('globToRegExp', () => {
  it('matches folders and nested files', () => {
    expect(globToRegExp('docs').test('docs/a/CLAUDE.md')).toBe(true);
    expect(globToRegExp('**/fixtures/**').test('tests/fixtures/AGENTS.md')).toBe(true);
    expect(globToRegExp('*.md').test('a/b.md')).toBe(false);
  });
});
