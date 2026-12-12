import type { LintResult } from './lint.js';

export type Format = 'text' | 'json' | 'github';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function format(result: LintResult, kind: Format, color = false): string {
  const { files, findings } = result;
  if (kind === 'json') {
    return JSON.stringify({ files: files.map((f) => ({ path: f.path, tool: f.tool })), findings }, null, 2);
  }
  if (kind === 'github') {
    // Workflow commands: GitHub turns each line into an annotation on the pull request.
    const esc = (s: string) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    const prop = (s: string) => esc(s).replace(/:/g, '%3A').replace(/,/g, '%2C');
    const lines = findings.map(
      (f) => `::${f.severity === 'error' ? 'error' : 'warning'} file=${prop(f.file)},line=${f.line},col=${f.column},title=${prop(`agent-rules-lint ${f.rule}`)}::${esc(f.message)}`
    );
    lines.push(summary(result));
    return lines.join('\n');
  }

  const c = (code: string, s: string) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
  if (!files.length) return 'No agent instruction files found (CLAUDE.md, AGENTS.md, .github/copilot-instructions.md, ...).';
  const out: string[] = [];
  let current = '';
  for (const f of findings) {
    if (f.file !== current) {
      if (current) out.push('');
      out.push(c('4', f.file));
      current = f.file;
    }
    const level = f.severity === 'error' ? c('31', 'error') : c('33', 'warn ');
    out.push(`  ${c('2', `${f.line}:${f.column}`.padEnd(7))} ${level}  ${f.message}  ${c('2', f.rule)}`);
  }
  if (out.length) out.push('');
  out.push(findings.length ? c('1', summary(result)) : c('32', summary(result)));
  return out.join('\n');
}

export function summary({ files, findings }: LintResult): string {
  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.length - errors;
  const checked = `${plural(files.length, 'instruction file')} checked`;
  if (!findings.length) return `No problems. ${checked}.`;
  return `${plural(findings.length, 'problem')} (${plural(errors, 'error')}, ${plural(warnings, 'warning')}). ${checked}.`;
}
