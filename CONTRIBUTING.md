# Contributing

Thanks for helping. False positive reports are the most useful thing you can send: every one makes the checker quieter for everyone.

## Set up

```bash
npm install
npm test
```

## Make a change

1. Open an issue first for a new rule, so we can agree it catches a real mistake.
2. Add a test for the case you fix, in `tests/`. The tests build small repos in a temp folder with `run()` from `tests/helpers.ts`.
3. Run `npm run typecheck`, `npm test` and `npm run build`.
4. Commit the rebuilt `dist/` and `plugins/agent-rules-lint-auto/dist/` folders. The GitHub Action and the automatic plugin run straight from them. If you change a rule, update `plugins/agent-rules-lint/skills/check/rules.md` too, since the directory plugin describes the checks in words, and CI fails if they are out of date.
5. Add a line to `CHANGELOG.md` under Unreleased.

## Rules for rules

* A rule must be cheap, offline and deterministic. No network calls, no models.
* Prefer silence to noise. If a check cannot tell a real problem from a normal line most of the time, it should not ship as a warning.
* Messages say what is wrong and, where it helps, what to do. They never print a secret.
* Fake secrets in tests are built at runtime, so the source never holds a real looking key.
