import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hookResponse } from '../src/hook.js';
import { repo } from './helpers.js';

const event = (root: string, file: string) =>
  JSON.stringify({ cwd: root, hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { file_path: join(root, file) } });

describe('hook mode', () => {
  it('returns problems in the edited instruction file as context for Claude', () => {
    const root = repo({ 'src/a.ts': '', 'CLAUDE.md': 'See `src/gone.ts`.', 'docs/AGENTS.md': 'See `src/other-gone.ts`.' });
    const out = JSON.parse(hookResponse(event(root, 'CLAUDE.md'), '')!);
    expect(out.hookSpecificOutput.hookEventName).toBe('PostToolUse');
    const ctx: string = out.hookSpecificOutput.additionalContext;
    expect(ctx).toContain('1 problem in CLAUDE.md');
    expect(ctx).toContain('line 1: `src/gone.ts` does not exist. (missing-path, warn)');
    expect(ctx).not.toContain('other-gone');
  });

  it('prefers CLAUDE_PROJECT_DIR over cwd', () => {
    const root = repo({ 'src/a.ts': '', 'apps/web/CLAUDE.md': 'See `src/gone.ts`.' });
    const input = JSON.stringify({ cwd: join(root, 'apps'), tool_input: { file_path: join(root, 'apps/web/CLAUDE.md') } });
    expect(hookResponse(input, root)).toContain('apps/web/CLAUDE.md');
  });

  it('stays silent for clean files, other files and files outside the project', () => {
    const root = repo({ 'CLAUDE.md': '# Fine', 'src/app.ts': 'See `src/gone.ts`.' });
    expect(hookResponse(event(root, 'CLAUDE.md'), '')).toBeNull();
    expect(hookResponse(event(root, 'src/app.ts'), '')).toBeNull();
    const outside = JSON.stringify({ cwd: root, tool_input: { file_path: join(root, '..', 'CLAUDE.md') } });
    expect(hookResponse(outside, '')).toBeNull();
  });

  it('stays silent on bad input and a broken config', () => {
    expect(hookResponse('not json', '')).toBeNull();
    expect(hookResponse('{}', '')).toBeNull();
    const root = repo({ 'CLAUDE.md': '@gone.md', '.agent-rules-lint.json': '{ broken' });
    expect(hookResponse(event(root, 'CLAUDE.md'), '')).toBeNull();
  });
});
