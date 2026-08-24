import { lstat, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, normalize, relative, resolve, sep } from 'node:path';
import { sha256File } from './hash.mjs';

export const DEFAULT_MAX_EVIDENCE_BYTES = 10 * 1024 * 1024;

function contained(root, target) {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..' + sep) && rel !== '..' && !isAbsolute(rel));
}

export async function verifyEvidenceRefs(evidence, baseDir='.', options={}) {
  const findings = [];
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_EVIDENCE_BYTES;
  const baseReal = await realpath(baseDir);
  for (const ref of evidence) {
    try {
      if (!ref?.path || !ref?.sha256) {
        findings.push({id:ref?.id ?? null, ok:false, reason:'path/hash missing'});
        continue;
      }
      const normalized = normalize(ref.path);
      if (isAbsolute(ref.path) || normalized === '..' || normalized.startsWith('..' + sep)) {
        findings.push({id:ref.id, ok:false, reason:'path escapes evidence root'});
        continue;
      }
      const candidate = resolve(baseReal, normalized);
      const targetReal = await realpath(candidate);
      if (!contained(baseReal, targetReal)) {
        findings.push({id:ref.id, ok:false, reason:'symlink/realpath escapes evidence root'});
        continue;
      }
      const info = await lstat(targetReal);
      if (!info.isFile()) {
        findings.push({id:ref.id, ok:false, reason:'evidence target is not a regular file'});
        continue;
      }
      if (info.size > maxBytes) {
        findings.push({id:ref.id, ok:false, reason:`evidence exceeds ${maxBytes} byte limit`, bytes:info.size});
        continue;
      }
      const actual = await sha256File(targetReal);
      findings.push({id:ref.id, ok:actual === ref.sha256, expected:ref.sha256, actual, bytes:info.size});
    } catch (error) {
      findings.push({id:ref?.id ?? null, ok:false, reason:error.code === 'ENOENT' ? 'evidence file missing' : error.message});
    }
  }
  return findings;
}
