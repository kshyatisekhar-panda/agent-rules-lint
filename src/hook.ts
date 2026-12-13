// Claude Code hook mode. After Claude writes or edits a file, Claude Code sends the event as
// JSON on stdin. When the file is an agent instruction file, lint the project and hand the
// problems in that file back to Claude as context. Anything else, or any error, stays silent:
// a hook must never get in the way of the session.
import { existsSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { toolFor } from './discover.js';
import { lint } from './lint.js';

interface HookInput {
  cwd?: string;
  hook_event_name?: string;
  tool_input?: { file_path?: string };
}

/** The JSON to print for a hook event, or null when there is nothing to say. */
export function hookResponse(raw: string, projectDir = process.env.CLAUDE_PROJECT_DIR): string | null {
  let input: HookInput;
  try {
    input = JSON.parse(raw);
  } catch {
    return null;
  }
  const filePath = input.tool_input?.file_path;
  const root = projectDir || input.cwd;
  if (!filePath || !root || !existsSync(root)) return null;

  const abs = isAbsolute(filePath) ? filePath : resolve(root, filePath);
  const rel = relative(root, abs).split(sep).join('/');
  if (rel.startsWith('..') || isAbsolute(rel) || !toolFor(rel)) return null;

  let findings;
  try {
    findings = lint(root).findings.filter((f) => f.file === rel);
  } catch {
    return null;
  }
  if (!findings.length) return null;

  const lines = findings.map((f) => `- line ${f.line}: ${f.message} (${f.rule}, ${f.severity})`);
  const context = [`agent-rules-lint found ${findings.length} problem${findings.length === 1 ? '' : 's'} in ${rel} after your edit:`, ...lines].join('\n');
  return JSON.stringify({
    hookSpecificOutput: { hookEventName: input.hook_event_name ?? 'PostToolUse', additionalContext: context.slice(0, 9_000) },
  });
}

export async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}
