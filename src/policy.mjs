import { deepClone } from './canonical.mjs';

export const DISCLOSURE = Object.freeze({ PUBLIC: 'public', COMMUNITY: 'community', PROTECTED: 'protected' });
const PUBLIC_CAPABILITY_FIELDS = new Set([
  'id','name','purpose','criticality','status','version','offlineCapability','resilienceTier',
  'lastTestedAt','confidence','publicDependencyClasses','publicEvidenceRefs','supersededBy'
]);

export function assertDisclosure(value) {
  if (!Object.values(DISCLOSURE).includes(value)) throw new Error(`invalid disclosure: ${value}`);
}

export function isPublicSummaryEligible(capability) {
  return capability.disclosure === DISCLOSURE.PUBLIC || capability.publicSummary === true;
}

export function publicCapability(capability) {
  if (!isPublicSummaryEligible(capability)) return null;
  const out = {};
  for (const [key, value] of Object.entries(capability)) {
    if (PUBLIC_CAPABILITY_FIELDS.has(key)) out[key] = deepClone(value);
  }
  out.disclosure = 'public';
  return out;
}

export function publicLedger(ledger) {
  return {
    schemaVersion: ledger.schemaVersion,
    ledgerId: ledger.ledgerId,
    generatedFrom: ledger.ledgerId,
    disclosure: 'public',
    capabilities: ledger.capabilities.map(publicCapability).filter(Boolean)
  };
}
