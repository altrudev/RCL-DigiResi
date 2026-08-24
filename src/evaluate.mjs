import { validateDrill } from './validate.mjs';
import { verifyEvidenceRefs } from './evidence.mjs';
import { sha256Object } from './hash.mjs';

const VALID = new Set(['demonstrated','degraded','failed','unknown']);

export function evaluateDrill(ledger, drill) {
  const cap = validateDrill(drill, ledger);
  const steps = drill.transitions.map((t, index) => {
    if (!t.observedState || t.observedState === 'unknown') return { index, result: 'unknown', reason: t.observedState ? 'observer recorded unknown' : 'no observedState' };
    if (t.observedState === t.expectedState) {
      const matched = t.observedState === 'degraded' ? 'degraded' : t.observedState === 'failed' ? 'failed' : 'demonstrated';
      return { index, result: matched };
    }
    if (t.observedState === 'degraded') return { index, result: 'degraded', reason:`expected ${t.expectedState}, observed degraded` };
    return { index, result: 'failed', reason: `expected ${t.expectedState}, observed ${t.observedState}` };
  });
  const results = steps.map(s => s.result);
  let verdict = 'demonstrated';
  if (results.includes('failed')) verdict = 'failed';
  else if (results.includes('unknown')) verdict = 'unknown';
  else if (results.includes('degraded')) verdict = 'degraded';
  if (!VALID.has(verdict)) throw new Error('internal verdict error');
  const result = {
    schemaVersion: 'rcl-result-0.2',
    drillId: drill.drillId,
    capabilityId: cap.id,
    scenario: drill.scenario,
    verdict,
    admissible: false,
    assurance: 'provisional-unverified-evidence',
    evaluatedAt: drill.observedAt ?? null,
    authority: drill.authority,
    steps,
    evidence: drill.evidence
  };
  return { ...result, resultDigest: sha256Object(result) };
}

export async function verifyAndEvaluateDrill(ledger, drill, evidenceRoot='.') {
  const provisional = evaluateDrill(ledger, drill);
  const evidenceFindings = await verifyEvidenceRefs(drill.evidence, evidenceRoot);
  const evidenceVerified = drill.evidence.length > 0 && evidenceFindings.every(f => f.ok);
  const result = {
    ...provisional,
    verdict: evidenceVerified ? provisional.verdict : 'unknown',
    admissible: evidenceVerified,
    assurance: evidenceVerified ? 'evidence-verified' : 'inadmissible-evidence',
    evidenceVerification: evidenceFindings
  };
  delete result.resultDigest;
  return { ...result, resultDigest: sha256Object(result) };
}
