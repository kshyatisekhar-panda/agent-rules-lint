export interface Line {
    /** 1-based line number. */
    no: number;
    text: string;
    inFence: boolean;
}
/** Every line of a file, marked with whether it sits inside a fenced code block. */
export declare function scanLines(lines: string[]): Line[];
export interface Span {
    value: string;
    /** 1-based column of the first character inside the backticks. */
    col: number;
}
/** Inline code spans on one line: `like this`. */
export declare function codeSpans(line: string): Span[];
/** The line with inline code blanked out, keeping every column where it was. */
export declare function withoutCode(line: string): string;
/** Drop YAML front matter, as used by Cursor .mdc and Copilot .instructions.md files. */
export declare function stripFrontMatter(text: string): string;
