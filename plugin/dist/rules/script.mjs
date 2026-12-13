import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { codeSpans, scanLines } from '../markdown.mjs';
// pnpm and yarn run a script when given a name that is not one of their own commands.
const BUILTIN = new Set([
    'add', 'install', 'i', 'ci', 'update', 'up', 'upgrade', 'upgrade-interactive', 'remove', 'rm', 'un', 'uninstall',
    'link', 'ln', 'unlink', 'import', 'rebuild', 'rb', 'prune', 'fetch', 'patch', 'patch-commit', 'dlx', 'exec', 'x',
    'create', 'init', 'list', 'ls', 'outdated', 'why', 'audit', 'licenses', 'publish', 'pack', 'store', 'env', 'setup',
    'config', 'root', 'bin', 'deploy', 'doctor', 'help', 'server', 'recursive', 'approve-builds', 'self-update', 'info',
    'cache', 'global', 'workspace', 'workspaces', 'set', 'plugin', 'node', 'constraints', 'dedupe', 'explain', 'npm',
    'search', 'stage', 'unplug', 'version', 'versions', 'login', 'logout', 'owner', 'tag', 'team', 'autoclean', 'check',
    'policies', 'run', 'install-test',
]);
const RUN = /\b(npm|pnpm|yarn|bun)\s+run(?:-script)?\s+(\w[\w:.-]*)/g;
const NPM_SHORT = /\bnpm\s+(test|start|stop|restart|t)\b/g;
const BARE = /\b(pnpm|yarn)\s+(\w[\w:.-]*)/g;
const CD = /\bcd\s+([^\s&;|]+)\s*&&/;
export const missingScript = {
    id: 'missing-script',
    severity: 'warn',
    description: 'Commands such as `npm run lint` where package.json has no such script. The agent runs it, fails, and improvises.',
    check({ root, files }) {
        const cache = new Map();
        const load = (dir) => {
            if (cache.has(dir))
                return cache.get(dir);
            let found = null;
            const pkg = join(dir, 'package.json');
            if (existsSync(pkg)) {
                try {
                    const json = JSON.parse(readFileSync(pkg, 'utf8'));
                    found = { path: relative(root, pkg).split(sep).join('/'), names: new Set(Object.keys(json.scripts ?? {})) };
                }
                catch {
                    found = null;
                }
            }
            cache.set(dir, found);
            return found;
        };
        // The nearest package.json at or above dir, stopping at the repo root.
        const nearest = (dir) => {
            let d = dir;
            for (;;) {
                const s = load(d);
                if (s)
                    return s;
                if (resolve(d) === resolve(root))
                    return null;
                const up = dirname(d);
                if (up === d)
                    return null;
                d = up;
            }
        };
        const out = [];
        for (const file of files) {
            const base = dirname(join(root, file.path));
            for (const line of scanLines(file.lines)) {
                // Explicit "npm run x" is a command wherever it appears. Bare "pnpm x" only counts inside
                // code, so prose like "use yarn or npm" is not read as a script called "or".
                const chunks = line.inFence
                    ? [{ text: line.text, offset: 0, code: true }]
                    : [{ text: line.text, offset: 0, code: false }, ...codeSpans(line.text).map((s) => ({ text: s.value, offset: s.col - 1, code: true }))];
                const seen = new Set();
                for (const chunk of chunks) {
                    const cd = CD.exec(chunk.text);
                    const scripts = nearest(cd ? resolve(root, cd[1]) : base);
                    if (!scripts)
                        continue;
                    const calls = [];
                    for (const m of chunk.text.matchAll(RUN))
                        calls.push({ pm: m[1], name: m[2], at: m.index });
                    if (chunk.code) {
                        for (const m of chunk.text.matchAll(NPM_SHORT))
                            calls.push({ pm: 'npm', name: m[1] === 't' ? 'test' : m[1], at: m.index });
                        for (const m of chunk.text.matchAll(BARE)) {
                            if (!BUILTIN.has(m[2]))
                                calls.push({ pm: m[1], name: m[2], at: m.index });
                        }
                    }
                    for (const call of calls) {
                        // "run npm run lint." ends a sentence; the full stop is not part of the name.
                        const c = { ...call, name: call.name.replace(/[.:]+$/, '') };
                        if (!c.name)
                            continue;
                        const key = `${c.pm}:${c.name}`;
                        if (seen.has(key) || scripts.names.has(c.name))
                            continue;
                        seen.add(key);
                        const rootScripts = load(root);
                        if (rootScripts?.names.has(c.name))
                            continue;
                        out.push({
                            file: file.path,
                            line: line.no,
                            column: chunk.offset + c.at + 1,
                            message: `"${c.pm} ${c.pm === 'npm' && ['test', 'start', 'stop', 'restart'].includes(c.name) ? '' : 'run '}${c.name}" but ${scripts.path} has no "${c.name}" script.`,
                        });
                    }
                }
            }
        }
        return out;
    },
};
