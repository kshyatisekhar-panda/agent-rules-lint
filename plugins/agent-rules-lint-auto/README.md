# Agent Rules Lint (automatic) for Claude Code

Keeps the files your coding agents read honest. It checks `CLAUDE.md`, `AGENTS.md`, `.github/copilot-instructions.md`, `GEMINI.md`, and Cursor, Windsurf and Cline rules for leaked secrets, `@imports` that load nothing, dead paths, `npm run` commands for scripts that do not exist, files past the size an agent reads, package manager mismatches and rules that contradict each other.

## Install

In Claude Code:

```
/plugin install agent-rules-lint-auto --marketplace kshyatisekhar-panda/agent-rules-lint
```

On versions before 2.1.275, add the marketplace first:

```
/plugin marketplace add kshyatisekhar-panda/agent-rules-lint
/plugin install agent-rules-lint-auto@agent-rules-lint
```

This is the full version, with a hook and the bundled linter. For a version with no code at all, install `agent-rules-lint` from the same marketplace, or from the Claude plugin directory once it is listed.

## What you get

* **`/agent-rules-lint-auto:check [folder]`** runs the linter on the project, explains each problem and proposes fixes. Claude also uses it on its own when you ask to review or clean up your CLAUDE.md or agent rules.
* **A hook that runs after Claude writes or edits a file.** When the file is an agent instruction file, the plugin lints the project and tells Claude about problems in that file, so a broken path or a leaked key is caught in the same turn. Edits to any other file are ignored.

## What it runs, reads and sends

* It runs `node` on the JavaScript files bundled in this plugin's `dist/` folder. They are compiled from the TypeScript source in the [repository](https://github.com/kshyatisekhar-panda/agent-rules-lint), not minified. Node 20 or newer must be installed.
* It reads files in your project: the instruction files listed above, `package.json` files, lockfile names, and `.agent-rules-lint.json` if you have one. It checks whether paths named in the instructions exist.
* For one rule it runs `git ls-files` in your project to see whether `CLAUDE.local.md` is tracked.
* It makes no network calls, sends nothing anywhere, stores nothing and changes no files. Edits only happen through Claude, when you approve them.
* The hook always exits successfully. Problems reach Claude as context; the hook never blocks a tool call.

## Rules

`secret`, `import-missing`, `missing-path`, `missing-script`, `too-long`, `package-manager`, `conflict`, `unlinked-agents-md`, `local-committed` and `empty-file`. The [main README](https://github.com/kshyatisekhar-panda/agent-rules-lint#rules) explains each one, the size limits, and how to turn rules off.

## Also available

The same linter works as a command line tool and as a GitHub Action that annotates pull requests. See the [repository](https://github.com/kshyatisekhar-panda/agent-rules-lint).

## Support

Report problems and false positives in [GitHub issues](https://github.com/kshyatisekhar-panda/agent-rules-lint/issues).

## License

MIT
