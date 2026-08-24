import { sha256Object } from './hash.mjs';

export function appendEvent(events, payload) {
  const prevHash = events.length ? events.at(-1).eventHash : null;
  const base = { seq: events.length + 1, prevHash, payload };
  return [...events, { ...base, eventHash: sha256Object(base) }];
}

export function verifyChain(events) {
  let prevHash = null;
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e.seq !== i + 1) return { ok:false, index:i, reason:'sequence mismatch' };
    if (e.prevHash !== prevHash) return { ok:false, index:i, reason:'previous hash mismatch' };
    const expected = sha256Object({ seq:e.seq, prevHash:e.prevHash, payload:e.payload });
    if (e.eventHash !== expected) return { ok:false, index:i, reason:'event hash mismatch' };
    prevHash = e.eventHash;
  }
  return { ok:true, events:events.length, headHash:prevHash };
}
