import type { Rule } from '../types.js';
import { conflict, packageManager } from './conflict.js';
import { importMissing, missingPath } from './paths.js';
import { missingScript } from './script.js';
import { secret } from './secret.js';
import { emptyFile, localCommitted, tooLong, unlinkedAgentsMd } from './size.js';

export const rules: Rule[] = [
  secret,
  importMissing,
  missingPath,
  missingScript,
  tooLong,
  packageManager,
  conflict,
  unlinkedAgentsMd,
  localCommitted,
  emptyFile,
];
