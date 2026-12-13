# Agent Rules Lint

Keeps the instruction files your coding agents read accurate. Ask Claude to check them, or run `/agent-rules-lint:check`, and it audits the instruction files for Claude Code, Codex, GitHub Copilot, Gemini CLI, Cursor, Windsurf and Cline for:

* API keys and tokens pasted into an instruction file
* imports that point at missing files, so the agent loads nothing
* paths and links to files that no longer exist
* commands for project scripts that do not exist
* files past the size an agent reads
* commands for the wrong package manager
* rules that contradict each other, across all the files
* a Claude Code instruction file that ignores the shared one next to it

Claude reports each problem with its file and line, proposes a fix, and asks before it changes anything.

## What it runs, reads and sends

This plugin is a single skill: instructions for Claude. It contains no code, no hooks and no servers. Claude does the checks with its Read, Grep, Glob and LS tools, so it reads files in your project and nothing else. Nothing is sent anywhere and nothing is stored. Files change only when you approve an edit.

## The checks

[rules.md](skills/check/rules.md) lists every check, the patterns it looks for, the size limits and why they matter.

## Support

Report problems and false positives through the support link on this listing.

## License

MIT
