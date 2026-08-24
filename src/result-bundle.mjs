import { sha256Object } from './hash.mjs';
import { verifyAndEvaluateDrill } from './evaluate.mjs';

export async function buildResultBundle(ledger, catalog, drill, evidenceRoot='.') {
  const result = await verifyAndEvaluateDrill(ledger,catalog,drill,evidenceRoot);
  const base = {schemaVersion:'rcl-result-bundle-0.3',ledgerId:ledger.ledgerId,ledgerDigest:sha256Object(ledger),scenarioCatalogDigest:sha256Object(catalog),drillId:drill.drillId,drillDigest:sha256Object(drill),result};
  return { ...base, bundleDigest: sha256Object(base) };
}
