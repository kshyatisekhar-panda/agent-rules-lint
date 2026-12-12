import { describe, expect, it } from 'vitest';
import { run } from './helpers.js';

// Fake keys are assembled at runtime so no real-looking secret sits in the source.
const r = (n: number, s = 'aB3') => s.repeat(Math.ceil(n / s.length)).slice(0, n);
const keys = {
  anthropic: `sk-ant-api03-${r(40)}`,
  openrouter: `sk-or-v1-${r(64, 'a1')}`,
  openai: `sk-proj-${r(40)}`,
  github: `ghp_${r(36)}`,
  aws: `AKIA${'ABCDEFGH23456789'}`,
  slack: `xoxb-${r(24, '12')}`,
};

describe('secret', () => {
  it.each(Object.entries(keys))('finds a %s key', (_, key) => {
    const found = run({ 'CLAUDE.md': `# Setup\nUse this key: ${key}\n` }, 'secret');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ line: 2, severity: 'error' });
  });

  it('names the most specific format, once', () => {
    const found = run({ 'AGENTS.md': keys.anthropic }, 'secret');
    expect(found).toHaveLength(1);
    expect(found[0].message).toContain('Anthropic');
  });

  it('never prints the whole secret', () => {
    const [f] = run({ 'AGENTS.md': keys.github }, 'secret');
    expect(f.message).not.toContain(keys.github);
  });

  it('finds a private key block', () => {
    expect(run({ 'CLAUDE.md': '-----BEGIN OPENSSH PRIVATE KEY-----' }, 'secret')).toHaveLength(1);
  });

  it('finds a key = value assignment', () => {
    const found = run({ '.cursorrules': `API_KEY = "${r(24, 'q7')}"` }, 'secret');
    expect(found).toHaveLength(1);
  });

  it.each([
    'API_KEY=your-api-key-here-please',
    'OPENAI_API_KEY=${OPENAI_API_KEY}',
    'token: process.env.GITHUB_TOKEN',
    'apiKey: <paste your key here>',
    'password = xxxxxxxxxxxxxxxxxxxx',
    'Call refreshAccessToken when the token expires.',
    'token: getTokenFromCredentialStore',
  ])('leaves a placeholder alone: %s', (line) => {
    expect(run({ 'CLAUDE.md': line }, 'secret')).toEqual([]);
  });
});
