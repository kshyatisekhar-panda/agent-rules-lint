import { describe, expect, it } from 'vitest';
import { main } from '../src/cli.js';
import { repo } from './helpers.js';

function cli(args: string[]) {
  const out: string[] = [];
  const code = main(args, (s) => out.push(s));
  return { code, out: out.join('\n') };
}

describe('cli', () => {
  const clean = () => repo({ 'package.json': '{"scripts":{"test":"vitest"}}', 'CLAUDE.md': '@AGENTS.md\nRun `npm test`.', 'AGENTS.md': '# Rules' });
  const broken = () => repo({ 'src/a.ts': '', 'CLAUDE.md': 'See `src/gone.ts`.\n@missing.md' });

  it('exits 0 and says so when there are no problems', () => {
    const r = cli([clean()]);
    expect(r).toEqual({ code: 0, out: 'No problems. 2 instruction files checked.' });
  });

  it('exits 1 on errors and prints them by file', () => {
    const r = cli([broken()]);
    expect(r.code).toBe(1);
    expect(r.out).toContain('CLAUDE.md');
    expect(r.out).toContain('error');
    expect(r.out).toContain('2 problems (1 error, 1 warning). 1 instruction file checked.');
  });

  it('exits 0 on warnings unless --strict', () => {
    const root = repo({ 'src/a.ts': '', 'CLAUDE.md': 'See `src/gone.ts`.' });
    expect(cli([root]).code).toBe(0);
    expect(cli([root, '--strict']).code).toBe(1);
  });

  it('prints GitHub annotations', () => {
    const r = cli([broken(), '--format', 'github']);
    expect(r.out).toContain('::warning file=CLAUDE.md,line=1,col=6,title=agent-rules-lint missing-path::`src/gone.ts` does not exist.');
    expect(r.out).toContain('::error file=CLAUDE.md,line=2');
  });

  it('prints JSON', () => {
    const r = cli([broken(), '--format=json']);
    const json = JSON.parse(r.out);
    expect(json.files).toEqual([{ path: 'CLAUDE.md', tool: 'Claude Code' }]);
    expect(json.findings).toHaveLength(2);
  });

  it('lists the files it found', () => {
    expect(cli([clean(), '--list']).out).toBe('AGENTS.md  (AGENTS.md)\nCLAUDE.md  (Claude Code)');
  });

  it('says when there is nothing to check', () => {
    expect(cli([repo({ 'README.md': '# hi' })]).out).toMatch(/^No agent instruction files found/);
  });

  it('rejects unknown options with exit code 2', () => {
    expect(cli(['--nope']).code).toBe(2);
    expect(cli(['--format', 'xml']).code).toBe(2);
  });
});
