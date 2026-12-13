import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { stripFrontMatter } from '../markdown.mjs';
const n = (x) => x.toLocaleString('en-US');
export const tooLong = {
    id: 'too-long',
    severity: 'warn',
    description: 'Files past the point where an agent truncates them or follows them less reliably.',
    check({ files, config: { limits } }) {
        const out = [];
        for (const file of files) {
            const name = file.path.split('/').pop();
            const lines = file.text.endsWith('\n') ? file.lines.length - 1 : file.lines.length;
            const at = (message) => out.push({ file: file.path, line: 1, column: 1, message });
            if (name === 'AGENTS.md' && Buffer.byteLength(file.text) > limits.codexBytes) {
                at(`${n(Buffer.byteLength(file.text))} bytes. Codex stops reading project docs at ${n(limits.codexBytes)} bytes by default, so the end is ignored.`);
            }
            else if (file.tool === 'GitHub Copilot' && file.text.length > limits.copilotChars) {
                at(`${n(file.text.length)} characters. Copilot code review reads only the first ${n(limits.copilotChars)}.`);
            }
            else if ((name === 'CLAUDE.md' || name === 'CLAUDE.local.md') && lines > limits.claudeLines) {
                at(`${n(lines)} lines. Anthropic suggests keeping CLAUDE.md under ${n(limits.claudeLines)}; move detail into skills or imported files.`);
            }
            else if (lines > limits.maxLines) {
                at(`${n(lines)} lines. Long instruction files are followed less reliably; split them.`);
            }
        }
        return out;
    },
};
export const emptyFile = {
    id: 'empty-file',
    severity: 'warn',
    description: 'An instruction file with nothing in it.',
    check({ files }) {
        return files
            .filter((f) => stripFrontMatter(f.text).trim() === '')
            .map((f) => ({ file: f.path, line: 1, column: 1, message: 'The file is empty.' }));
    },
};
export const localCommitted = {
    id: 'local-committed',
    severity: 'warn',
    description: 'CLAUDE.local.md is for personal notes and should not be in git.',
    check({ root, files }) {
        const local = files.filter((f) => f.path.split('/').pop() === 'CLAUDE.local.md');
        if (!local.length || !existsSync(join(root, '.git')))
            return [];
        const out = [];
        for (const f of local) {
            try {
                execFileSync('git', ['ls-files', '--error-unmatch', f.path], { cwd: root, stdio: 'ignore' });
                out.push({ file: f.path, line: 1, column: 1, message: 'CLAUDE.local.md is tracked by git. It holds personal notes; add it to .gitignore.' });
            }
            catch {
                /* not tracked, or git is missing */
            }
        }
        return out;
    },
};
export const unlinkedAgentsMd = {
    id: 'unlinked-agents-md',
    severity: 'warn',
    description: 'CLAUDE.md and AGENTS.md side by side with no link. Claude Code reads only CLAUDE.md, so the two drift apart.',
    check({ files }) {
        const out = [];
        for (const claude of files.filter((f) => f.path.split('/').pop() === 'CLAUDE.md')) {
            const dir = claude.path.includes('/') ? claude.path.slice(0, claude.path.lastIndexOf('/') + 1) : '';
            const agents = files.find((f) => f.path === `${dir}AGENTS.md`);
            if (!agents)
                continue;
            if (/AGENTS\.md/.test(claude.text))
                continue;
            out.push({
                file: claude.path,
                line: 1,
                column: 1,
                message: `${agents.path} sits next to this file but is never mentioned. Claude Code does not read AGENTS.md; add @AGENTS.md here.`,
            });
        }
        return out;
    },
};
