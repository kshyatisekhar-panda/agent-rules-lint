import type { AgentFile, Rule } from '../types.js';
/**
 * Decide whether an inline code span is meant as a path in this repo.
 * Errs on the side of silence: a missed dead path costs less than noise.
 */
export declare function asRepoPath(root: string, file: AgentFile, raw: string): string | null;
export declare const missingPath: Rule;
export declare const importMissing: Rule;
