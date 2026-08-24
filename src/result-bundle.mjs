import { sha256Object } from './hash.mjs';
import { verifyAndEvaluateDrill } from './evaluate.mjs';

export async function buildResultBundle(ledger, drill, evidenceRoot='.') {
  const result = await verifyAndEvaluateDrill(ledger, drill, evidenceRoot);
  const base = {
    schemaVersion: 'rcl-result-bundle-0.2',
    ledgerId: ledger.ledgerId,
    ledgerDigest: sha256Object(ledger),
    drillId: drill.drillId,
    drillDigest: sha256Object(drill),
    result
  };
  return { ...base, bundleDigest: sha256Object(base) };
}
