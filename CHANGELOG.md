# Changelog

All notable changes to this project are written down here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.1] - 2026-12-13

### Changed

* The directory plugin's README and description no longer carry install steps, web links or file names that the directory's text check flags. The checks themselves are unchanged.

## [0.3.0] - 2026-12-13

### Added

* `agent-rules-lint`, a plugin with no code for the Claude plugin directory. Its skill gives Claude the same checks, done with Read, Grep, Glob and LS.

### Changed

* The plugin with the hook is now `agent-rules-lint-auto`, in `plugins/agent-rules-lint-auto`. Install it with `/plugin install agent-rules-lint-auto --marketplace kshyatisekhar-panda/agent-rules-lint`.
* The marketplace lists both plugins. Plugin icons moved to `.claude-plugin/icon.png`.

## [0.2.0] - 2026-12-13

### Added

* A Claude Code plugin in `plugin/`. The `/agent-rules-lint:check` skill lints the project and proposes fixes, and a hook warns Claude right after it writes or edits an instruction file.
* A plugin marketplace file, so the plugin installs with `/plugin install agent-rules-lint --marketplace kshyatisekhar-panda/agent-rules-lint`.
* `--hook` mode in the CLI, which reads a Claude Code hook event from stdin.

## [0.1.0] - 2026-12-12

### Added

* Finds agent instruction files for Claude Code, AGENTS.md, GitHub Copilot, Gemini CLI, Cursor, Windsurf and Cline.
* Ten rules: `secret`, `import-missing`, `missing-path`, `missing-script`, `too-long`, `package-manager`, `conflict`, `unlinked-agents-md`, `local-committed` and `empty-file`.
* Text, JSON and GitHub annotation output, with exit codes for CI.
* A GitHub Action.
* `.agent-rules-lint.json` for rule levels, ignored paths and size limits, plus disable comments.
* A demo repo in `examples/messy-repo`.

[Unreleased]: https://github.com/kshyatisekhar-panda/agent-rules-lint/compare/v0.3.1...HEAD
[0.3.1]: https://github.com/kshyatisekhar-panda/agent-rules-lint/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/kshyatisekhar-panda/agent-rules-lint/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/kshyatisekhar-panda/agent-rules-lint/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/kshyatisekhar-panda/agent-rules-lint/releases/tag/v0.1.0
