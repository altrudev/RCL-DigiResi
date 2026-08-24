import { validateDrill } from './validate.mjs';
import { verifyEvidenceRefs } from './evidence.mjs';
import { sha256Object } from './hash.mjs';

const VALID = new Set(['demonstrated','degraded','failed','unknown']);

export function evaluateDrill(ledger, catalog, drill) {
  const {capability:cap,scenario} = validateDrill(drill, ledger, catalog);
  const steps = drill.transitions.map((t, index) => {
    if (!t.observedState || t.observedState === 'unknown') return { index, injectionId:t.injectionId, result: 'unknown', reason: t.observedState ? 'observer recorded unknown' : 'no observedState' };
    if (t.observedState === t.expectedState) {
      const matched = t.observedState === 'degraded' ? 'degraded' : t.observedState === 'failed' ? 'failed' : 'demonstrated';
      return { index, injectionId:t.injectionId, result: matched };
    }
    if (t.observedState === 'degraded') return { index, injectionId:t.injectionId, result: 'degraded', reason:`expected ${t.expectedState}, observed degraded` };
    return { index, injectionId:t.injectionId, result: 'failed', reason: `expected ${t.expectedState}, observed ${t.observedState}` };
  });
  const results = steps.map(s => s.result); let verdict = 'demonstrated';
  if (results.includes('failed')) verdict = 'failed'; else if (results.includes('unknown')) verdict = 'unknown'; else if (results.includes('degraded')) verdict = 'degraded';
  if(drill.safety.stopConditionTriggered) verdict='unknown';
  if (!VALID.has(verdict)) throw new Error('internal verdict error');
  const result = {
    schemaVersion: 'rcl-result-0.3', drillId: drill.drillId, capabilityId: cap.id,
    scenarioRef: drill.scenarioRef, scenarioName:scenario.name, verdict, admissible: false,
    assurance: drill.safety.stopConditionTriggered?'provisional-stopped-by-safety-bound':'provisional-unverified-evidence',
    evaluatedAt: drill.observedAt ?? null, authority: drill.authority, safety:drill.safety, steps, evidence: drill.evidence
  };
  return { ...result, resultDigest: sha256Object(result) };
}

export async function verifyAndEvaluateDrill(ledger, catalog, drill, evidenceRoot='.') {
  const provisional = evaluateDrill(ledger,catalog,drill);
  const evidenceFindings = await verifyEvidenceRefs(drill.evidence, evidenceRoot);
  const evidenceVerified = drill.evidence.length > 0 && evidenceFindings.every(f => f.ok);
  const safetyStopped=drill.safety.stopConditionTriggered;
  const result = {
    ...provisional,
    verdict: evidenceVerified ? provisional.verdict : 'unknown',
    admissible: evidenceVerified,
    assurance: evidenceVerified ? (safetyStopped?'evidence-verified-safety-stop':'evidence-verified') : 'inadmissible-evidence',
    evidenceVerification: evidenceFindings
  };
  delete result.resultDigest; return { ...result, resultDigest: sha256Object(result) };
}
