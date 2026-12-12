import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
const SKIP_DIRS = new Set([
    'node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.svelte-kit', 'coverage',
    'vendor', '.venv', 'venv', '__pycache__', 'target', '.turbo', '.vercel', '.cache', '.astro',
]);
/** Which agent reads a file, or null when it is not an instruction file. Path uses forward slashes. */
export function toolFor(path) {
    const name = path.split('/').pop();
    if (name === 'CLAUDE.md' || name === 'CLAUDE.local.md')
        return 'Claude Code';
    if (/(^|\/)\.claude\/rules\/.+\.md$/.test(path))
        return 'Claude Code';
    if (name === 'AGENTS.md' || name === 'AGENTS.override.md')
        return 'AGENTS.md';
    if (path === '.github/copilot-instructions.md')
        return 'GitHub Copilot';
    if (/^\.github\/instructions\/.+\.instructions\.md$/.test(path))
        return 'GitHub Copilot';
    if (name === 'GEMINI.md')
        return 'Gemini CLI';
    if (name === '.cursorrules')
        return 'Cursor';
    if (/(^|\/)\.cursor\/rules\/.+\.mdc?$/.test(path))
        return 'Cursor';
    if (name === '.windsurfrules')
        return 'Windsurf';
    if (/(^|\/)\.windsurf\/rules\/.+\.md$/.test(path))
        return 'Windsurf';
    if (name === '.clinerules')
        return 'Cline';
    if (/(^|\/)\.clinerules\/.+\.md$/.test(path))
        return 'Cline';
    return null;
}
/** Turn a simple glob (`*` and `**`) into a test on repo-relative paths. */
export function globToRegExp(glob) {
    let re = '';
    for (let i = 0; i < glob.length; i++) {
        const c = glob[i];
        if (c === '*' && glob[i + 1] === '*') {
            re += '.*';
            i++;
            if (glob[i + 1] === '/')
                i++;
        }
        else if (c === '*') {
            re += '[^/]*';
        }
        else if (c === '?') {
            re += '[^/]';
        }
        else {
            re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
        }
    }
    return new RegExp(`^${re}(/.*)?$`);
}
/** Find every agent instruction file under root. */
export function discover(root, ignore = []) {
    const ignores = ignore.map(globToRegExp);
    const found = [];
    const walk = (dir) => {
        let entries;
        try {
            entries = readdirSync(dir);
        }
        catch {
            return;
        }
        for (const name of entries.sort()) {
            const abs = join(dir, name);
            const rel = relative(root, abs).split(sep).join('/');
            if (ignores.some((re) => re.test(rel)))
                continue;
            let st;
            try {
                st = statSync(abs);
            }
            catch {
                continue;
            }
            if (st.isDirectory()) {
                if (!SKIP_DIRS.has(name))
                    walk(abs);
                continue;
            }
            const tool = toolFor(rel);
            if (!tool)
                continue;
            const text = readFileSync(abs, 'utf8').replace(/^﻿/, '');
            found.push({ path: rel, abs, tool, text, lines: text.split(/\r?\n/) });
        }
    };
    walk(root);
    return found;
}
