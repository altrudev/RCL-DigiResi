import { lstat, realpath } from 'node:fs/promises';
import { isAbsolute, normalize, relative, resolve, sep } from 'node:path';
import { sha256File } from './hash.mjs';

export const DEFAULT_MAX_EVIDENCE_BYTES = 10 * 1024 * 1024;

function contained(root, target) {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..' + sep) && rel !== '..' && !isAbsolute(rel));
}

export async function resolveEvidencePath(ref, baseDir='.', options={}) {
  if (!ref?.path || !ref?.sha256) throw new Error('path/hash missing');
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_EVIDENCE_BYTES;
  const baseReal = await realpath(baseDir);
  const normalized = normalize(ref.path);
  if (isAbsolute(ref.path) || normalized === '..' || normalized.startsWith('..' + sep)) throw new Error('path escapes evidence root');
  const candidate = resolve(baseReal, normalized);
  const targetReal = await realpath(candidate);
  if (!contained(baseReal, targetReal)) throw new Error('symlink/realpath escapes evidence root');
  const info = await lstat(targetReal);
  if (!info.isFile()) throw new Error('evidence target is not a regular file');
  if (info.size > maxBytes) throw new Error(`evidence exceeds ${maxBytes} byte limit`);
  return {path:targetReal,bytes:info.size};
}

export async function verifyEvidenceRefs(evidence, baseDir='.', options={}) {
  const findings = [];
  for (const ref of evidence) {
    try {
      const target = await resolveEvidencePath(ref,baseDir,options);
      const actual = await sha256File(target.path);
      findings.push({id:ref.id, ok:actual === ref.sha256, expected:ref.sha256, actual, bytes:target.bytes});
    } catch (error) {
      findings.push({id:ref?.id ?? null, ok:false, reason:error.message});
    }
  }
  return findings;
}
