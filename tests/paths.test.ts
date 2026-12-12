import { describe, expect, it } from 'vitest';
import { run } from './helpers.js';

describe('missing-path', () => {
  const base = { 'src/app.ts': '', 'src/components/Button.tsx': '', 'docs/setup.md': '', 'package.json': '{}' };

  it('flags a code span that names a missing file', () => {
    const found = run({ ...base, 'CLAUDE.md': 'Routes live in `src/routes.ts`.' }, 'missing-path');
    expect(found.map((f) => f.message)).toEqual(['`src/routes.ts` does not exist.']);
    expect(found[0]).toMatchObject({ line: 1, column: 17 });
  });

  it('accepts files that exist, from the root or next to the instruction file', () => {
    const files = {
      ...base,
      'CLAUDE.md': 'See `src/app.ts`, `package.json` and `src/components/`.',
      'src/AGENTS.md': 'Start in `app.ts`. Buttons are in `components/Button.tsx`.',
    };
    expect(run(files, 'missing-path')).toEqual([]);
  });

  it('flags a missing folder only when its first folder exists', () => {
    const found = run({ ...base, 'AGENTS.md': 'Hooks go in `src/hooks`. Clone `vercel/next.js` and use `feat/my-branch`.' }, 'missing-path');
    expect(found.map((f) => f.message)).toEqual(['`src/hooks` does not exist.']);
  });

  it.each([
    'Built with `Node.js` and `Next.js`.',
    'Copy `.env.example` to `.env`.',
    'Install `@types/node`.',
    'Run `npm run build`.',
    'Bump to `1.2.3`.',
    'See `https://example.com/a.md`.',
    'Match `**/*.test.ts`.',
    'Absolute paths like `/etc/hosts` and `~/notes.md` are not checked.',
    'Imports use `.js` extensions even for `.ts` files.',
    'The database defaults to `./app.db`, and the server mounts `../apps` at runtime.',
  ])('stays quiet on things that are not repo paths: %s', (text) => {
    expect(run({ ...base, 'CLAUDE.md': text }, 'missing-path')).toEqual([]);
  });

  it('strips a line number suffix', () => {
    expect(run({ ...base, 'CLAUDE.md': 'The bug is at `src/app.ts:42`.' }, 'missing-path')).toEqual([]);
  });

  it('ignores fenced code blocks', () => {
    expect(run({ ...base, 'CLAUDE.md': '```\ncat src/missing.ts `src/missing.ts`\n```' }, 'missing-path')).toEqual([]);
  });

  it('checks relative Markdown links from the file, and root links from the repo', () => {
    const files = {
      ...base,
      'docs/AGENTS.md': '[Setup](setup.md), [gone](./gone.md#part), [web](https://x.dev), [top](#top), [app](/src/app.ts), [no](/src/no.ts)',
    };
    expect(run(files, 'missing-path').map((f) => f.message)).toEqual([
      'Link target `./gone.md` does not exist.',
      'Link target `/src/no.ts` does not exist.',
    ]);
  });
});

describe('import-missing', () => {
  it('flags an @import of a missing file in CLAUDE.md', () => {
    const found = run({ 'CLAUDE.md': 'Project rules: @AGENTS.md\nAlso @docs/style.md' }, 'import-missing');
    expect(found.map((f) => [f.line, f.message])).toEqual([
      [1, 'Import @AGENTS.md points at a missing file, so nothing is loaded.'],
      [2, 'Import @docs/style.md points at a missing file, so nothing is loaded.'],
    ]);
    expect(found[0].severity).toBe('error');
  });

  it('resolves imports relative to the file', () => {
    expect(run({ 'apps/web/CLAUDE.md': '@./notes.md and @../shared.md', 'apps/web/notes.md': '', 'apps/shared.md': '' }, 'import-missing')).toEqual([]);
  });

  it('ignores emails, package names, code and other tools', () => {
    const files = {
      'CLAUDE.md': 'Mail me@site.md. Use @types/node. Run `@missing.md`.\n```\n@inside-fence.md\n```',
      'AGENTS.md': '@missing.md is not an import in AGENTS.md',
    };
    expect(run(files, 'import-missing')).toEqual([]);
  });
});
