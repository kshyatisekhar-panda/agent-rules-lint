---
name: check
description: Lint the AI agent instruction files in this repository (CLAUDE.md, AGENTS.md, .github/copilot-instructions.md, GEMINI.md, Cursor, Windsurf and Cline rules) for leaked secrets, broken @imports, dead paths, missing package.json scripts, size limits, package manager mismatches and conflicting rules, then propose fixes. Use when the user asks to check, audit, lint, clean up or review CLAUDE.md, AGENTS.md or their agent rules.
argument-hint: "[folder]"
allowed-tools: Bash(node ${CLAUDE_PLUGIN_ROOT}/dist/cli.mjs:*), Read, Grep, Glob
---

# Check agent instruction files

1. Run the linter on the folder the user named, or on `.` when they named none:

   ```
   node ${CLAUDE_PLUGIN_ROOT}/dist/cli.mjs $ARGUMENTS --format json
   ```

   The JSON has `files` (every instruction file found and the agent that reads it) and `findings` (each with `file`, `line`, `rule`, `severity` and `message`). Exit code 1 only means problems were found.

2. If `files` is empty, say that no agent instruction files were found and stop.

3. Report the findings grouped by file, errors first, in plain words. Keep it short.

4. Propose a fix for each finding. Read the file and the surrounding code before you suggest anything:
   * `secret`: tell the user to remove the value and rotate the key now. Never repeat the secret, not even partly.
   * `import-missing`, `missing-path`: use Glob to look for the file under a new name or folder. Suggest the corrected path, or removing the line if the file is gone for good.
   * `missing-script`: read the nearest package.json and suggest the script that does the job, or the plain command.
   * `package-manager`: point out which lockfile the repo has and ask the user which manager is right before changing anything.
   * `conflict`: show both lines and ask the user which rule wins. Do not pick one yourself.
   * `too-long`: suggest which sections could move into a separate file loaded with an `@path` import, or into a skill.
   * `unlinked-agents-md`: suggest adding a line `@AGENTS.md` to CLAUDE.md.
   * `local-committed`: suggest `git rm --cached CLAUDE.local.md` and adding it to .gitignore.
   * `empty-file`: suggest deleting the file or writing the rules it was meant to hold.

5. Apply the edits the user agrees to, then run the linter again and report what is left.

Rules can be turned off in `.agent-rules-lint.json`, and one line can be skipped with `<!-- agent-rules-lint-disable-next-line rule -->` above it. Mention this only when the user says a finding is wrong.
