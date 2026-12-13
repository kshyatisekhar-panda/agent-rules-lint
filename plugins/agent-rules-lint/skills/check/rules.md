# Checks for agent instruction files

## Files

Look for these, in every folder:

| Pattern | Read by |
| --- | --- |
| `**/CLAUDE.md`, `**/CLAUDE.local.md`, `**/.claude/rules/*.md` | Claude Code |
| `**/AGENTS.md`, `**/AGENTS.override.md` | Codex and other agents that read AGENTS.md |
| `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md` | GitHub Copilot |
| `**/GEMINI.md` | Gemini CLI |
| `**/.cursorrules`, `**/.cursor/rules/*.mdc` | Cursor |
| `**/.windsurfrules`, `**/.windsurf/rules/*.md` | Windsurf |
| `**/.clinerules`, `**/.clinerules/*.md` | Cline |

## 1. secret (error)

Search each file with Grep for these patterns:

```text
sk-ant-[A-Za-z0-9_-]{20,}                 Anthropic API key
sk-or-v1-[A-Za-z0-9]{32,}                 OpenRouter API key
sk-(proj-|svcacct-)?[A-Za-z0-9_-]{32,}    OpenAI API key
gh[pousr]_[A-Za-z0-9]{36,}                GitHub token
github_pat_[A-Za-z0-9_]{40,}              GitHub token
(AKIA|ASIA)[0-9A-Z]{16}                   AWS access key ID
xox[abprs]-[A-Za-z0-9-]{10,}              Slack token
AIza[0-9A-Za-z_-]{35}                     Google API key
[sr]k_live_[0-9A-Za-z]{20,}               Stripe secret key
hf_[A-Za-z0-9]{30,}                       Hugging Face token
-----BEGIN [A-Z ]*PRIVATE KEY-----        Private key
```

Also flag lines like `api_key = value`, `secret: value`, `token = value` or `password = value` where the value is 16 or more characters and mixes letters and digits. Skip values that are clearly placeholders: they contain `your`, `example`, `xxxx`, `<`, `${`, `process.env`, `changeme` or `***`.

Fix: tell the user to delete the value and rotate the key now, because anyone with the repository and every agent can read it. Suggest an environment variable instead.

## 2. import-missing (error)

Only in files read by Claude Code or Gemini CLI. A word that starts with an at sign followed by a path, such as `@docs/style.md` or `@./notes.md`, outside inline code and code blocks, is an import: the agent loads that file into its context. Count it only when the path ends in a file extension or starts with `./` or `../`. Resolve it from the folder of the file that holds it, and check with Glob that it exists.

Fix: correct the path, or remove the line. A missing import loads nothing and the agent does not say so.

## 3. missing-path (warning)

Check paths written in inline code and Markdown link targets, outside code blocks.

Treat inline code as a repository path only when:

* it has no spaces, quotes, globs (`*`), URLs, `~` or a leading `/`, and
* it has a source file extension (`.ts`, `.md`, `.json`, `.py` and the like), or it contains a slash and its first folder exists in the repository, or it is one of the usual folders such as `src`, `docs`, `app`, `packages` or `tests`.

Skip library names like `Node.js` or `Next.js`, package names starting with `@`, `.env` files, version numbers, bare extensions like `.ts`, and runtime paths starting with `./` or `../` that do not name a source file.

A path counts as present when it exists next to the instruction file or from the repository root. Link targets are resolved from the file's folder; skip links to URLs, `mailto:` and `#anchors`.

Fix: use Glob to find the file under a new name or folder and suggest the corrected path. If it is gone for good, suggest removing the line.

## 4. missing-script (warning)

Find commands like `npm run NAME`, `pnpm run NAME`, `yarn run NAME`, and in code (inline code or code blocks) also `npm test`, `npm start`, `pnpm NAME` and `yarn NAME`, where NAME is not one of the tool's own commands (`install`, `add`, `remove`, `update`, `exec`, `dlx`, `create`, `init` and so on).

Read the nearest `package.json` at or above the instruction file and look at its `scripts`. Also accept a script from the root `package.json`. If a line starts with `cd SOMEFOLDER &&`, use the `package.json` in that folder. If there is no `package.json`, skip this check.

Fix: suggest the script that does the job, or adding the missing script.

## 5. too-long (warning)

| File | Limit | Why |
| --- | --- | --- |
| `CLAUDE.md`, `CLAUDE.local.md` | 200 lines | Anthropic suggests keeping each memory file under about 200 lines. |
| `AGENTS.md` | 32 KiB | Codex stops reading project docs at 32 KiB by default. |
| Copilot instruction files | 4,000 characters | Copilot code review reads only the first 4,000 characters. |
| Any other file | 500 lines | A general ceiling. |

Fix: suggest which sections could move into a separate file loaded with an import, or into a skill.

## 6. package-manager (warning)

Look for lockfiles at the repository root: `package-lock.json` means npm, `pnpm-lock.yaml` means pnpm, `yarn.lock` means yarn. Then find install and run commands in the instructions, such as `npm install`, `pnpm add` or `yarn run`. Flag a command for a different package manager than the lockfile, once per file. Ignore lines that say not to use it ("never use npm"). Running one-off tools through a package runner is fine in any project.

If there is no lockfile and the files use different package managers, flag that they disagree. If there are several lockfiles, mention it once and move on.

Fix: point out which lockfile the repository has and ask which manager is right.

## 7. conflict (warning)

Read all the files together and look for rules that contradict each other: "always use X" against "never use X" or "avoid X", one file saying tabs and another spaces, two different test frameworks or formatters each called the standard. Compare across files and inside each file.

Fix: show both lines with their files and ask which rule wins.

## 8. unlinked-agents-md (warning)

When a `CLAUDE.md` sits in the same folder as an `AGENTS.md` and never mentions it, the two drift apart, because Claude Code reads only `CLAUDE.md`.

Fix: suggest adding a line with an import of `AGENTS.md` to `CLAUDE.md`.

## 9. local-committed (warning)

`CLAUDE.local.md` is for personal notes. If one exists, Read the `.gitignore` files and check that it is listed.

Fix: suggest adding it to `.gitignore`, and removing it from the repository if it was committed.

## 10. empty-file (warning)

A file with nothing in it, or only YAML front matter.

Fix: suggest deleting it or writing the rules it was meant to hold.
