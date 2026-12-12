import type { LintResult } from './lint.js';
export type Format = 'text' | 'json' | 'github';
export declare function format(result: LintResult, kind: Format, color?: boolean): string;
export declare function summary({ files, findings }: LintResult): string;
