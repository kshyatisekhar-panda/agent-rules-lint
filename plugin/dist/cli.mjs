#!/usr/bin/env node
import { readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { hookResponse, readStdin } from './hook.mjs';
import { lint } from './lint.mjs';
import { format } from './report.mjs';
import { rules } from './rules/index.mjs';
const HELP = `agent-rules-lint [dir] [options]

Checks the instruction files AI coding agents read: CLAUDE.md, AGENTS.md,
.github/copilot-instructions.md, GEMINI.md, Cursor, Windsurf and Cline rules.

Options
  --format <text|json|github>  Output format. github prints pull request annotations.
  --strict                     Exit with 1 on warnings too, not only on errors.
  --list                       List the instruction files found and stop.
  --rules                      List the rules and stop.
  --hook                       Claude Code hook mode: read the event from stdin.
  -v, --version                Print the version.
  -h, --help                   Show this help.

Exit codes: 0 no errors, 1 problems found, 2 bad usage or config.
Config: .agent-rules-lint.json in the checked folder. See the README.`;
export function main(argv, write = (s) => process.stdout.write(`${s}\n`)) {
    let dir = '.';
    let fmt = 'text';
    let strict = false;
    let list = false;
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '-h' || a === '--help') {
            write(HELP);
            return 0;
        }
        else if (a === '-v' || a === '--version') {
            write(version());
            return 0;
        }
        else if (a === '--rules') {
            for (const r of rules)
                write(`${r.id.padEnd(20)} ${r.severity.padEnd(6)} ${r.description}`);
            return 0;
        }
        else if (a === '--format' || a.startsWith('--format=')) {
            const v = a.includes('=') ? a.split('=')[1] : argv[++i];
            if (v !== 'text' && v !== 'json' && v !== 'github') {
                write(`Unknown format "${v}". Use text, json or github.`);
                return 2;
            }
            fmt = v;
        }
        else if (a === '--strict') {
            strict = true;
        }
        else if (a === '--list') {
            list = true;
        }
        else if (a.startsWith('-')) {
            write(`Unknown option "${a}". Run with --help.`);
            return 2;
        }
        else {
            dir = a;
        }
    }
    let result;
    try {
        result = lint(dir);
    }
    catch (err) {
        write(err.message);
        return 2;
    }
    if (list) {
        if (!result.files.length)
            write('No agent instruction files found.');
        for (const f of result.files)
            write(`${f.path}  (${f.tool})`);
        return 0;
    }
    const color = fmt === 'text' && process.stdout.isTTY === true && !process.env.NO_COLOR;
    write(format(result, fmt, color));
    const failing = result.findings.filter((f) => strict || f.severity === 'error');
    return failing.length ? 1 : 0;
}
/** From package.json in the repo, or plugin.json when running inside the Claude Code plugin. */
function version() {
    for (const rel of ['../package.json', '../.claude-plugin/plugin.json']) {
        try {
            return JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8')).version;
        }
        catch {
            /* try the next one */
        }
    }
    return 'unknown';
}
// Run only when executed, not when imported by the tests. realpath follows the npm bin symlink.
function invokedDirectly() {
    if (!process.argv[1])
        return false;
    try {
        return pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url;
    }
    catch {
        return false;
    }
}
if (invokedDirectly()) {
    if (process.argv.includes('--hook')) {
        // Always exit 0: problems go back to Claude as context, never as a failed hook.
        readStdin()
            .then((raw) => {
            const out = hookResponse(raw);
            if (out)
                process.stdout.write(`${out}\n`);
        })
            .catch(() => { });
    }
    else {
        process.exitCode = main(process.argv.slice(2));
    }
}
