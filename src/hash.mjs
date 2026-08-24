import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { canonicalize } from './canonical.mjs';

export function sha256Text(text) {
  return createHash('sha256').update(text).digest('hex');
}

export function sha256Object(value) {
  return sha256Text(canonicalize(value));
}

export async function sha256File(path) {
  const bytes = await readFile(path);
  return createHash('sha256').update(bytes).digest('hex');
}
