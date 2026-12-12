# Changelog

All notable changes to this project are written down here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-12

### Added

* Finds agent instruction files for Claude Code, AGENTS.md, GitHub Copilot, Gemini CLI, Cursor, Windsurf and Cline.
* Ten rules: `secret`, `import-missing`, `missing-path`, `missing-script`, `too-long`, `package-manager`, `conflict`, `unlinked-agents-md`, `local-committed` and `empty-file`.
* Text, JSON and GitHub annotation output, with exit codes for CI.
* A GitHub Action.
* `.agent-rules-lint.json` for rule levels, ignored paths and size limits, plus disable comments.
* A demo repo in `examples/messy-repo`.

[Unreleased]: https://github.com/kshyatisekhar-panda/agent-rules-lint/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/kshyatisekhar-panda/agent-rules-lint/releases/tag/v0.1.0
