import { describe, expect, it } from 'vitest';
import { run } from './helpers.js';

const pkg = (scripts: Record<string, string>) => JSON.stringify({ name: 'x', scripts });

describe('missing-script', () => {
  it('flags npm run with a script that does not exist', () => {
    const found = run({ 'package.json': pkg({ build: 'tsc' }), 'CLAUDE.md': 'Before you commit, run npm run lint.' }, 'missing-script');
    expect(found.map((f) => f.message)).toEqual(['"npm run lint" but package.json has no "lint" script.']);
  });

  it('accepts scripts that exist, in prose, spans and fences', () => {
    const files = {
      'package.json': pkg({ build: 'tsc', test: 'vitest', 'test:e2e': 'playwright test' }),
      'AGENTS.md': 'Run `npm run build` then npm test.\n```bash\nnpm run test:e2e\nnpm run build -- --watch\n```',
    };
    expect(run(files, 'missing-script')).toEqual([]);
  });

  it('reads bare pnpm and yarn commands inside code only', () => {
    const files = {
      'package.json': pkg({ dev: 'vite' }),
      'CLAUDE.md': 'Use yarn or pnpm, either works.\n\n```\npnpm install\npnpm dev\npnpm typecheck\nyarn add zod\n```',
    };
    expect(run(files, 'missing-script').map((f) => [f.line, f.message])).toEqual([[6, '"pnpm run typecheck" but package.json has no "typecheck" script.']]);
  });

  it('uses the nearest package.json, then the root one', () => {
    const files = {
      'package.json': pkg({ lint: 'eslint .' }),
      'apps/web/package.json': pkg({ dev: 'next dev' }),
      'apps/web/AGENTS.md': '`pnpm dev`, `pnpm lint` and `pnpm storybook`',
    };
    expect(run(files, 'missing-script').map((f) => f.message)).toEqual(['"pnpm run storybook" but apps/web/package.json has no "storybook" script.']);
  });

  it('follows cd dir && in a command', () => {
    const files = {
      'package.json': pkg({}),
      'apps/api/package.json': pkg({ migrate: 'prisma migrate' }),
      'CLAUDE.md': '```\ncd apps/api && npm run migrate\n```',
    };
    expect(run(files, 'missing-script')).toEqual([]);
  });

  it('does nothing without a package.json', () => {
    expect(run({ 'CLAUDE.md': 'npm run anything' }, 'missing-script')).toEqual([]);
  });
});
