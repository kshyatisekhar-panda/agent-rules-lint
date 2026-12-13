// Specific formats first: an Anthropic key also looks like a generic sk- key.
const PATTERNS = [
    { name: 'Anthropic API key', re: /sk-ant-[A-Za-z0-9_-]{20,}/g },
    { name: 'OpenRouter API key', re: /sk-or-v1-[A-Za-z0-9]{32,}/g },
    { name: 'OpenAI API key', re: /sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}/g },
    { name: 'GitHub token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/g },
    { name: 'AWS access key ID', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
    { name: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g },
    { name: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}/g },
    { name: 'Stripe secret key', re: /\b[sr]k_live_[0-9A-Za-z]{20,}/g },
    { name: 'Hugging Face token', re: /\bhf_[A-Za-z0-9]{30,}/g },
    { name: 'private key', re: /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/g },
];
// key = value, where the value is long and mixes letters and digits.
const ASSIGNMENT = /\b(api[_-]?key|secret|token|password|passwd)\b["']?\s*[:=]\s*["']?([^\s"'`,;]{16,})/gi;
const PLACEHOLDER = /x{4,}|your|example|placeholder|changeme|dummy|redacted|<|>|\$\{|\$[A-Z_]|process\.env|env\(|\*{3,}|\.{3}/i;
/** Enough of a match to find it, never the secret itself. */
const mask = (s) => `${s.slice(0, 6)}…`;
export const secret = {
    id: 'secret',
    severity: 'error',
    description: 'API keys, tokens and private keys pasted into an instruction file. Agents and anyone with the repo can read them.',
    check({ files }) {
        const out = [];
        for (const file of files) {
            file.lines.forEach((line, i) => {
                const taken = [];
                const free = (a, b) => taken.every(([x, y]) => b <= x || a >= y);
                for (const { name, re } of PATTERNS) {
                    for (const m of line.matchAll(re)) {
                        const a = m.index;
                        const b = a + m[0].length;
                        if (!free(a, b))
                            continue;
                        taken.push([a, b]);
                        out.push({ file: file.path, line: i + 1, column: a + 1, message: `Possible ${name} (${mask(m[0])}). Remove it and rotate the key.` });
                    }
                }
                for (const m of line.matchAll(ASSIGNMENT)) {
                    const value = m[2];
                    const a = m.index + m[0].lastIndexOf(value);
                    if (!free(a, a + value.length))
                        continue;
                    if (PLACEHOLDER.test(value) || !/\d/.test(value) || !/[A-Za-z]/.test(value))
                        continue;
                    taken.push([a, a + value.length]);
                    out.push({ file: file.path, line: i + 1, column: a + 1, message: `Possible secret in "${m[1]}" (${mask(value)}). Use an environment variable instead.` });
                }
            });
        }
        return out;
    },
};
