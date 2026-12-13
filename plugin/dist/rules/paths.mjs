import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { codeSpans, scanLines, withoutCode } from '../markdown.mjs';
const EXT = /\.(md|mdx|mdc|json|jsonc|ts|tsx|mts|cts|js|jsx|mjs|cjs|py|yml|yaml|toml|css|scss|sass|less|html|sh|bash|ps1|lock|txt|sql|go|rs|java|kt|rb|php|cs|astro|vue|svelte|ini|cfg|xml|csv|graphql|gql|prisma|proto|tf|dockerfile)$/i;
// Library names that look like files: Node.js, Next.js, Socket.IO.
const TECH = /^(node|next|vue|nuxt|express|three|chart|d3|socket|ember|backbone|react|alpine|anime|moment|day|p5|pixi|babylon|brain|ml5|engine|ammo|matter|paper|fabric|video|hls|dash|tone|reveal|impress)\.(js|io)$/i;
// Folders that are almost always part of the repo when named, even if they are gone now.
const COMMON_DIRS = new Set([
    'src', 'app', 'apps', 'packages', 'lib', 'libs', 'docs', 'doc', 'test', 'tests', 'spec', 'scripts', 'config',
    'public', '.github', 'components', 'pages', 'server', 'client', 'api', 'tools', 'examples', 'infra',
]);
function fileDir(root, file) {
    return dirname(join(root, file.path));
}
/** True when the target exists next to the instruction file or from the repo root. */
function exists(root, file, target) {
    if (isAbsolute(target))
        return existsSync(target);
    return existsSync(resolve(fileDir(root, file), target)) || existsSync(resolve(root, target));
}
/**
 * Decide whether an inline code span is meant as a path in this repo.
 * Errs on the side of silence: a missed dead path costs less than noise.
 */
export function asRepoPath(root, file, raw) {
    const t = raw.replace(/(:\d+){1,2}$/, '').replace(/#L\d+(-L\d+)?$/, '');
    if (!t || /\s|[*?{}<>$|"'`\\[\]()=,;!]|^-|:\/\/|^~|^\/|^@/.test(t))
        return null;
    if (!/^[\w.\/-]+$/.test(t))
        return null;
    if (TECH.test(t))
        return null;
    const last = t.replace(/\/$/, '').split('/').pop() ?? '';
    if (!last || last === '.' || last === '..')
        return null;
    if (last.startsWith('.env'))
        return null; // created from .env.example, rarely committed
    if (/^\d+(\.\d+)+$/.test(last))
        return null; // a version number
    if (!t.includes('/') && /^\.\w+$/.test(t) && EXT.test(t))
        return null; // an extension like `.ts`
    if (/^\.{1,2}\//.test(t)) {
        // ./ and ../ are often runtime paths (`./data.db`, `../apps` from a server folder). Only
        // check them when they stay inside the repo and name a source file or a folder.
        const abs = resolve(fileDir(root, file), t);
        if (relative(root, abs).startsWith('..'))
            return null;
        return EXT.test(last) || t.endsWith('/') ? t : null;
    }
    if (!t.includes('/'))
        return EXT.test(last) ? t : null;
    // A slash path counts when its first folder exists or is a usual repo folder, so
    // owner/repo, vercel/next.js, feat/branch and text/html stay quiet.
    const first = t.split('/')[0];
    if (exists(root, file, first))
        return t;
    return EXT.test(last) && COMMON_DIRS.has(first) ? t : null;
}
export const missingPath = {
    id: 'missing-path',
    severity: 'warn',
    description: 'File paths and Markdown links that point at nothing. An agent told to read a missing file guesses instead.',
    check({ root, files }) {
        const out = [];
        for (const file of files) {
            for (const line of scanLines(file.lines)) {
                if (line.inFence)
                    continue;
                for (const span of codeSpans(line.text)) {
                    const p = asRepoPath(root, file, span.value);
                    if (p && !exists(root, file, p)) {
                        out.push({ file: file.path, line: line.no, column: span.col, message: `\`${p}\` does not exist.` });
                    }
                }
                const prose = withoutCode(line.text);
                for (const m of prose.matchAll(/\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)/g)) {
                    let target = m[1];
                    if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(target))
                        continue;
                    target = target.replace(/[#?].*$/, '');
                    if (!target)
                        continue;
                    try {
                        target = decodeURI(target);
                    }
                    catch {
                        /* keep as written */
                    }
                    const resolved = target.startsWith('/') ? join(root, target) : resolve(fileDir(root, file), target);
                    if (!existsSync(resolved)) {
                        out.push({ file: file.path, line: line.no, column: m.index + 1, message: `Link target \`${target}\` does not exist.` });
                    }
                }
            }
        }
        return out;
    },
};
// @path imports. Claude Code and Gemini CLI pull the named file into the context.
const IMPORT = /(^|[\s(])@((?:\.{1,2}\/)?[\w.\/-]+)/g;
export const importMissing = {
    id: 'import-missing',
    severity: 'error',
    description: 'An @path import in CLAUDE.md or GEMINI.md that names a missing file, so the agent silently loads nothing.',
    check({ root, files }) {
        const out = [];
        for (const file of files) {
            if (file.tool !== 'Claude Code' && file.tool !== 'Gemini CLI')
                continue;
            for (const line of scanLines(file.lines)) {
                if (line.inFence)
                    continue;
                const prose = withoutCode(line.text);
                for (const m of prose.matchAll(IMPORT)) {
                    const target = m[2].replace(/[.,:;]+$/, '');
                    const last = target.split('/').pop() ?? '';
                    if (!EXT.test(last) && !/^\.{1,2}\//.test(target))
                        continue;
                    const resolved = resolve(fileDir(root, file), target);
                    if (!existsSync(resolved)) {
                        out.push({
                            file: file.path,
                            line: line.no,
                            column: m.index + m[1].length + 1,
                            message: `Import @${target} points at a missing file, so nothing is loaded.`,
                        });
                    }
                }
            }
        }
        return out;
    },
};
