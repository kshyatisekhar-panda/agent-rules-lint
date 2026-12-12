export type Severity = 'error' | 'warn';
export type RuleId = 'secret' | 'import-missing' | 'missing-path' | 'missing-script' | 'too-long' | 'package-manager' | 'conflict' | 'unlinked-agents-md' | 'local-committed' | 'empty-file';
export type Tool = 'Claude Code' | 'AGENTS.md' | 'GitHub Copilot' | 'Gemini CLI' | 'Cursor' | 'Windsurf' | 'Cline';
/** One instruction file an agent reads. */
export interface AgentFile {
    /** Path relative to the repo root, with forward slashes. */
    path: string;
    abs: string;
    tool: Tool;
    text: string;
    lines: string[];
}
export interface Finding {
    rule: RuleId;
    severity: Severity;
    file: string;
    line: number;
    column: number;
    message: string;
}
export interface Limits {
    /** Lines in a CLAUDE.md before we warn. Anthropic suggests staying under 200. */
    claudeLines: number;
    /** Bytes in AGENTS.md. Codex stops reading project docs at 32 KiB by default. */
    codexBytes: number;
    /** Characters in a Copilot instructions file. Copilot code review reads the first 4,000. */
    copilotChars: number;
    /** Lines in any other instruction file before we warn. */
    maxLines: number;
}
export interface Config {
    rules: Partial<Record<RuleId, Severity | 'off'>>;
    ignore: string[];
    limits: Limits;
}
export interface Context {
    root: string;
    files: AgentFile[];
    config: Config;
}
/** A rule returns findings without a severity; the runner fills it in from defaults and config. */
export type RawFinding = Omit<Finding, 'severity' | 'rule'>;
export interface Rule {
    id: RuleId;
    severity: Severity;
    description: string;
    check(ctx: Context): RawFinding[];
}
