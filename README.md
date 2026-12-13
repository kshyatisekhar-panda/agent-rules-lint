# agent-rules-lint

[![CI](https://github.com/kshyatisekhar-panda/agent-rules-lint/actions/workflows/ci.yml/badge.svg)](https://github.com/kshyatisekhar-panda/agent-rules-lint/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A linter for the files AI coding agents read before they touch your code: `CLAUDE.md`, `AGENTS.md`, `.github/copilot-instructions.md`, `GEMINI.md`, and Cursor, Windsurf and Cline rules.

These files rot like any other docs. A script gets renamed, a folder moves, someone pastes an API key while testing, and two files end up saying opposite things. A person reading them would notice. An agent follows them, fails, and improvises. This tool finds those problems before the agent does.

It has no runtime dependencies, makes no network calls and never sends your files anywhere.

## What it looks like

Run against the [demo repo](examples/messy-repo), which has mistakes on purpose:

```text
$ npx github:kshyatisekhar-panda/agent-rules-lint examples/messy-repo

.github/copilot-instructions.md
  3:34    warn   "pnpm run typecheck" but package.json has no "typecheck" script.  missing-script

AGENTS.md
  4:3     warn   "Never use vitest" conflicts with "Always use Vitest" at CLAUDE.md:16.  conflict
  5:11    warn   Link target `docs/architecture.md` does not exist.  missing-path

CLAUDE.md
  1:1     warn   AGENTS.md sits next to this file but is never mentioned. Claude Code does not read AGENTS.md; add @AGENTS.md here.  unlinked-agents-md
  8:1     warn   Uses npm, but the repo has pnpm-lock.yaml, so it is a pnpm project.  package-manager
  10:1    warn   "pnpm run lint" but package.json has no "lint" script.  missing-script
  15:53   warn   `src/routes.ts` does not exist.  missing-path
  17:17   error  Import @docs/conventions.md points at a missing file, so nothing is loaded.  import-missing

8 problems (1 error, 7 warnings). 3 instruction files checked.
```

## Use it

### From the command line

Node 20 or newer.

```bash
npx github:kshyatisekhar-panda/agent-rules-lint          # check the current folder
npx github:kshyatisekhar-panda/agent-rules-lint path/to/repo --strict
```

| Option | What it does |
| --- | --- |
| `--format text\|json\|github` | Output format. `github` prints annotations for pull requests. |
| `--strict` | Exit with 1 on warnings too, not only on errors. |
| `--list` | List the instruction files found and stop. |
| `--rules` | List the rules and stop. |

Exit codes: `0` no errors, `1` problems found, `2` bad usage or config.

### In Claude Code

There are two plugins in this repository's marketplace. Pick one.

| Plugin | What it does | Install |
| --- | --- | --- |
| [agent-rules-lint](plugins/agent-rules-lint/README.md) | A skill with the same checks, done by Claude with its own file tools. No code, no hooks. This is the version for the Claude plugin directory. | `/plugin install agent-rules-lint --marketplace kshyatisekhar-panda/agent-rules-lint` |
| [agent-rules-lint-auto](plugins/agent-rules-lint-auto/README.md) | Runs this linter with Node, and adds a hook that checks an instruction file the moment Claude edits it. Needs Node 20. | `/plugin install agent-rules-lint-auto --marketplace kshyatisekhar-panda/agent-rules-lint` |

Then run `/agent-rules-lint:check` (or `/agent-rules-lint-auto:check`), or just ask Claude to review your CLAUDE.md.

### In GitHub Actions

```yaml
name: Agent rules
on: [pull_request]
permissions:
  contents: read
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: kshyatisekhar-panda/agent-rules-lint@v0.1.0
        with:
          strict: "true"   # optional: fail on warnings too
          path: .          # optional
```

Problems show up as annotations on the lines in the pull request.

## Files it reads

| File | Agent |
| --- | --- |
| `CLAUDE.md`, `CLAUDE.local.md`, `.claude/rules/*.md` | Claude Code |
| `AGENTS.md`, `AGENTS.override.md` | Codex, and the many agents that read AGENTS.md |
| `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md` | GitHub Copilot |
| `GEMINI.md` | Gemini CLI |
| `.cursorrules`, `.cursor/rules/*.mdc` | Cursor |
| `.windsurfrules`, `.windsurf/rules/*.md` | Windsurf |
| `.clinerules`, `.clinerules/*.md` | Cline |

It looks in every folder, skipping `node_modules`, build output and other generated folders.

## Rules

| Rule | Default | What it catches |
| --- | --- | --- |
| `secret` | error | API keys and tokens (Anthropic, OpenAI, OpenRouter, GitHub, AWS, Slack, Google, Stripe, Hugging Face), private keys, and `api_key = ...` lines with real looking values. The message shows only the first six characters. |
| `import-missing` | error | An `@path` import in `CLAUDE.md` or `GEMINI.md` that names a missing file. The agent loads nothing and does not tell you. |
| `missing-path` | warn | Paths in inline code and Markdown links that do not exist. Paths are tried next to the instruction file and from the repo root. |
| `missing-script` | warn | `npm run x`, `pnpm x` or `yarn x` where the nearest `package.json` has no such script. Follows `cd dir &&`. |
| `too-long` | warn | Past the limits below, where agents cut a file off or follow it less reliably. |
| `package-manager` | warn | Commands for npm in a pnpm repo and the like, based on the lockfile. Without a lockfile, files that disagree. `npx` is allowed everywhere. |
| `conflict` | warn | "Always use X" in one place and "never use X" in another, across all files. |
| `unlinked-agents-md` | warn | `CLAUDE.md` next to an `AGENTS.md` it never mentions. Claude Code does not read `AGENTS.md`, so the two drift apart. |
| `local-committed` | warn | `CLAUDE.local.md` tracked by git. It is meant for personal notes. |
| `empty-file` | warn | A file with nothing in it, or only front matter. |

### Size limits

| File | Limit | Why |
| --- | --- | --- |
| `CLAUDE.md` | 200 lines | Anthropic's Claude Code docs suggest keeping each memory file under about 200 lines. |
| `AGENTS.md` | 32,768 bytes | Codex stops reading project docs at 32 KiB by default (`project_doc_max_bytes`). |
| Copilot instructions | 4,000 characters | Copilot code review reads only the first 4,000 characters of an instructions file. |
| Anything else | 500 lines | A general ceiling. |

These numbers come from each vendor's docs at the time of writing and they change. All of them can be set in the config.

## Configure

Put `.agent-rules-lint.json` in the folder you check:

```json
{
  "rules": {
    "missing-path": "error",
    "conflict": "off"
  },
  "ignore": ["examples/**", "legacy"],
  "limits": {
    "claudeLines": 300,
    "codexBytes": 32768,
    "copilotChars": 4000,
    "maxLines": 500
  }
}
```

Each rule takes `"error"`, `"warn"` or `"off"`. Unknown rule names are an error, so typos do not pass quietly.

To silence one line, put a comment above it. Leave out the rule name to silence every rule.

```md
<!-- agent-rules-lint-disable-next-line missing-path -->
The new router will live in `src/router.ts`.
```

For a whole file, use `<!-- agent-rules-lint-disable missing-path -->` anywhere in it.

## How it decides what is a path

Inline code holds paths, but also package names, branch names, versions and library names like `Node.js`. The checker would rather miss a dead path than flag ten things that are fine, so:

* A name with no slash counts only if it has a source file extension (`package.json`, `README.md`).
* A path with a slash counts if its first folder exists (`src/hooks` when `src/` is there) or is a usual repo folder like `src` or `docs`. That keeps `vercel/next.js` and `feat/login` quiet.
* `./` and `../` paths count only if they stay inside the repo and name a source file or a folder, since `./data.db` is usually a runtime path.
* Absolute paths, home paths, URLs, globs, `.env` files, versions and bare extensions like `.ts` are skipped.
* Fenced code blocks are not checked for paths, but they are checked for commands.

If it still flags something that is fine, please [open an issue](https://github.com/kshyatisekhar-panda/agent-rules-lint/issues/new?template=false-positive.md) with the line.

## Use it from code

```ts
import { lint, format } from 'agent-rules-lint';

const result = lint('.');
console.log(format(result, 'text'));
```

## Develop

```bash
npm install
npm test          # vitest
npm run build     # compiles to dist/ and plugins/agent-rules-lint-auto/dist/, both committed
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
