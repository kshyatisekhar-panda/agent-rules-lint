import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { scanLines } from '../markdown.mjs';
const LOCKFILES = [
    ['package-lock.json', 'npm'],
    ['npm-shrinkwrap.json', 'npm'],
    ['pnpm-lock.yaml', 'pnpm'],
    ['yarn.lock', 'yarn'],
    ['bun.lock', 'bun'],
    ['bun.lockb', 'bun'],
];
// A package manager used as a command. npx, pnpx and bunx are left out on purpose: people
// run one-off tools with npx in pnpm projects all the time.
const PM_COMMAND = /\b(npm|pnpm|yarn|bun)\s+(install|i|ci|add|run|test|start|remove|exec|dlx|build|dev|lint)\b/g;
const NEGATION = /\b(not|never|don't|dont|avoid|instead of|rather than|no)\b/i;
export const packageManager = {
    id: 'package-manager',
    severity: 'warn',
    description: 'Instructions that use a different package manager than the lockfile, or disagree with each other.',
    check({ root, files }) {
        const locks = LOCKFILES.filter(([f]) => existsSync(join(root, f))).map(([, pm]) => pm);
        const expected = new Set(locks).size === 1 ? locks[0] : null;
        const mentions = [];
        for (const file of files) {
            for (const line of scanLines(file.lines)) {
                for (const m of line.text.matchAll(PM_COMMAND)) {
                    if (NEGATION.test(line.text.slice(0, m.index)))
                        continue;
                    mentions.push({ file: file.path, line: line.no, column: m.index + 1, pm: m[1] });
                }
            }
        }
        const out = [];
        if (expected) {
            const lock = LOCKFILES.find(([, pm]) => pm === expected)[0];
            const reported = new Set();
            for (const m of mentions) {
                const key = `${m.file}:${m.pm}`;
                if (m.pm === expected || reported.has(key))
                    continue;
                reported.add(key);
                out.push({ file: m.file, line: m.line, column: m.column, message: `Uses ${m.pm}, but the repo has ${lock}, so it is a ${expected} project.` });
            }
            return out;
        }
        if (locks.length)
            return out; // several lockfiles: a repo problem, not an instruction problem
        const used = [...new Set(mentions.map((m) => m.pm))];
        if (used.length < 2)
            return out;
        const reported = new Set();
        for (const m of mentions) {
            const key = `${m.file}:${m.pm}`;
            if (reported.has(key))
                continue;
            reported.add(key);
            out.push({ file: m.file, line: m.line, column: m.column, message: `The instructions use ${used.join(' and ')}, and no lockfile says which is right.` });
        }
        return out;
    },
};
const ALWAYS = /\b(?:always|must|should)\s+(?:use|run|prefer)\s+([@\w./-]+)/gi;
const NEVER = /\b(?:(?:never|don't|do not|must not|mustn't|should not|shouldn't)\s+(?:use|run)|avoid(?:\s+using)?)\s+([@\w./-]+)/gi;
const FILLER = new Set(['the', 'a', 'an', 'any', 'it', 'this', 'that', 'them', 'these', 'those', 'of', 'to']);
const norm = (s) => s.replace(/[.,:;]+$/, '').toLowerCase();
export const conflict = {
    id: 'conflict',
    severity: 'warn',
    description: 'One place says "always use X" and another says "never use X".',
    check({ files }) {
        const always = [];
        const never = [];
        for (const file of files) {
            for (const line of scanLines(file.lines)) {
                if (line.inFence)
                    continue;
                const text = line.text.replace(/`/g, '');
                for (const [re, into] of [[ALWAYS, always], [NEVER, never]]) {
                    for (const m of text.matchAll(re)) {
                        const obj = norm(m[1]);
                        if (!obj || FILLER.has(obj))
                            continue;
                        into.push({ file: file.path, line: line.no, column: m.index + 1, obj, said: m[0].trim() });
                    }
                }
            }
        }
        const out = [];
        for (const a of always) {
            for (const b of never.filter((n) => n.obj === a.obj)) {
                out.push({ file: b.file, line: b.line, column: b.column, message: `"${b.said}" conflicts with "${a.said}" at ${a.file}:${a.line}.` });
            }
        }
        return out;
    },
};
