# Agent Rules Lint

Keeps the files your coding agents read honest. Ask Claude to check them, or run `/agent-rules-lint:check`, and it audits `CLAUDE.md`, `AGENTS.md`, `.github/copilot-instructions.md`, `GEMINI.md`, and Cursor, Windsurf and Cline rules for:

* API keys and tokens pasted into an instruction file
* imports that point at missing files, so the agent loads nothing
* paths and links to files that no longer exist
* commands for package.json scripts that do not exist
* files past the size an agent reads
* commands for the wrong package manager
* rules that contradict each other, across all the files
* a CLAUDE.md that ignores the AGENTS.md next to it

Claude reports each problem with its file and line, proposes a fix, and asks before it changes anything.

## Install

In Claude Code:

```
/plugin install agent-rules-lint --marketplace kshyatisekhar-panda/agent-rules-lint
```

## What it runs, reads and sends

This plugin is a single skill: instructions for Claude. It contains no code, no hooks and no servers. Claude does the checks with its Read, Grep, Glob and LS tools, so it reads files in your project and nothing else. Nothing is sent anywhere and nothing is stored. Files change only when you approve an edit.

## The checks

[skills/check/rules.md](skills/check/rules.md) lists every check, the patterns it looks for, the size limits and why they matter.

## Also available

The same checks exist as a command line tool, a GitHub Action that annotates pull requests, and a Claude Code plugin with a hook that checks a file the moment Claude edits it. See the [repository](https://github.com/kshyatisekhar-panda/agent-rules-lint).

## Support

Report problems and false positives in [GitHub issues](https://github.com/kshyatisekhar-panda/agent-rules-lint/issues).

## License

MIT
