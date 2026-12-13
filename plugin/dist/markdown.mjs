// Small helpers for reading Markdown line by line without a parser.
const FENCE = /^\s*(```|~~~)/;
/** Every line of a file, marked with whether it sits inside a fenced code block. */
export function scanLines(lines) {
    const out = [];
    let inFence = false;
    let marker = '';
    lines.forEach((text, i) => {
        const m = FENCE.exec(text);
        if (m) {
            if (!inFence) {
                inFence = true;
                marker = m[1];
            }
            else if (m[1] === marker) {
                inFence = false;
            }
            out.push({ no: i + 1, text, inFence: true });
            return;
        }
        out.push({ no: i + 1, text, inFence });
    });
    return out;
}
/** Inline code spans on one line: `like this`. */
export function codeSpans(line) {
    const spans = [];
    const re = /`([^`]+)`/g;
    let m;
    while ((m = re.exec(line)))
        spans.push({ value: m[1], col: m.index + 2 });
    return spans;
}
/** The line with inline code blanked out, keeping every column where it was. */
export function withoutCode(line) {
    return line.replace(/`[^`]*`/g, (s) => ' '.repeat(s.length));
}
/** Drop YAML front matter, as used by Cursor .mdc and Copilot .instructions.md files. */
export function stripFrontMatter(text) {
    return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
}
