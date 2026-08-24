import { deepClone } from './canonical.mjs';

export const DISCLOSURE = Object.freeze({ PUBLIC: 'public', COMMUNITY: 'community', PROTECTED: 'protected' });
const PUBLIC_CAPABILITY_FIELDS = new Set(['id','name','purpose','criticality','status','version','offlineCapability','resilienceTier','lastTestedAt','confidence','publicDependencyClasses','publicEvidenceRefs','supersededBy']);
const COMMUNITY_CAPABILITY_FIELDS = new Set([...PUBLIC_CAPABILITY_FIELDS,'operatingModes','communityEvidenceRefs']);

export function assertDisclosure(value) { if (!Object.values(DISCLOSURE).includes(value)) throw new Error(`invalid disclosure: ${value}`); }
export function isPublicSummaryEligible(c) { return c.disclosure === DISCLOSURE.PUBLIC || c.publicSummary === true; }
export function isCommunitySummaryEligible(c) { return c.disclosure !== DISCLOSURE.PROTECTED || c.communitySummary === true || c.publicSummary === true; }

export function publicCapability(capability) {
  if (!isPublicSummaryEligible(capability)) return null;
  const out = {}; for (const [key, value] of Object.entries(capability)) if (PUBLIC_CAPABILITY_FIELDS.has(key)) out[key] = deepClone(value);
  out.disclosure = 'public'; return out;
}

export function communityCapability(capability) {
  if (!isCommunitySummaryEligible(capability)) return null;
  const out={}; for(const [key,value] of Object.entries(capability)) if(COMMUNITY_CAPABILITY_FIELDS.has(key)) out[key]=deepClone(value);
  out.dependencies=(capability.dependencies??[]).filter(d=>d.disclosure!=='protected').map(d=>deepClone(d));
  out.disclosure='community'; return out;
}

function projection(ledger,kind,capabilities){return {schemaVersion:ledger.schemaVersion,projectionVersion:`rcl-${kind}-projection-0.3`,ledgerId:ledger.ledgerId,generatedFrom:ledger.ledgerId,disclosure:kind,capabilities};}
export function publicLedger(ledger) { return projection(ledger,'public',ledger.capabilities.map(publicCapability).filter(Boolean)); }
export function communityLedger(ledger) { return projection(ledger,'community',ledger.capabilities.map(communityCapability).filter(Boolean)); }
