import type { AgentFile, Config, Finding } from './types.js';
export declare const CONFIG_FILE = ".agent-rules-lint.json";
export declare const defaultConfig: () => Config;
/** Read .agent-rules-lint.json from the root, if there is one, on top of the defaults. */
export declare function loadConfig(root: string): Config;
export interface LintResult {
    root: string;
    files: AgentFile[];
    findings: Finding[];
}
export declare function lint(rootDir: string, config?: Config): LintResult;
