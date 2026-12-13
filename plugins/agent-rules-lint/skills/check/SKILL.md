---
name: check
description: Audit the AI agent instruction files in this repository (CLAUDE.md, AGENTS.md, .github/copilot-instructions.md, GEMINI.md, Cursor, Windsurf and Cline rules) for leaked secrets, broken imports, dead paths, missing package.json scripts, size limits, package manager mismatches and rules that contradict each other, then propose fixes. Use when the user asks to check, audit, lint, clean up or review CLAUDE.md, AGENTS.md or their agent rules.
argument-hint: "[folder]"
allowed-tools: Read, Grep, Glob, LS
---

# Check agent instruction files

Audit the files coding agents read before they work in this repository. Work only with Read, Grep, Glob and LS. Do not change any file until the user agrees to the fix.

Check the folder the user named, or the project root when they named none. The full checklist, with patterns and limits, is in [rules.md](rules.md). Read it before you start.

## Steps

1. **Find the files.** Use Glob with the patterns in the "Files" section of rules.md. Skip `node_modules`, `.git`, `dist`, `build`, `.next`, `coverage` and other generated folders. If nothing is found, say so and stop.
2. **Read each file in full.** Note which agent reads it.
3. **Run every check in rules.md**, in order, on every file. Record each problem with the file, the line number, the check name and one plain sentence.
4. **Report.** Group by file, errors first, then warnings. Keep each finding to one line. End with the totals, for example "7 problems (1 error, 6 warnings) in 3 files".
5. **Propose fixes**, using the advice in rules.md for each check. Look at the code before you suggest a path or a command, so the fix is real.
6. **Ask before you edit.** Apply only the fixes the user agrees to, then run the checks again on the changed files and report what is left.

## Ground rules

* Never repeat a secret, not even part of it beyond the first six characters.
* When two rules contradict each other, or the package manager is unclear, show both sides and ask. Do not pick one yourself.
* Only report what you checked. If a check could not be done, for example because a file was too large to read, say so.
* Prefer silence to noise. Skip anything that is clearly an example, a placeholder or a file the instructions say will be created.
