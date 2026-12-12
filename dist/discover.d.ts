import type { AgentFile, Tool } from './types.js';
/** Which agent reads a file, or null when it is not an instruction file. Path uses forward slashes. */
export declare function toolFor(path: string): Tool | null;
/** Turn a simple glob (`*` and `**`) into a test on repo-relative paths. */
export declare function globToRegExp(glob: string): RegExp;
/** Find every agent instruction file under root. */
export declare function discover(root: string, ignore?: string[]): AgentFile[];
