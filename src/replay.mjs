import { sha256Object } from './hash.mjs';
const ORDER={failed:0,unknown:1,degraded:2,demonstrated:3};
function req(c,m){if(!c)throw new Error(m);}

export function compareResultBundles(previous,current){
  req(previous?.schemaVersion==='rcl-result-bundle-0.3','previous result bundle version invalid');
  req(current?.schemaVersion==='rcl-result-bundle-0.3','current result bundle version invalid');
  req(previous.ledgerId===current.ledgerId,'ledger mismatch');
  req(previous.result?.capabilityId===current.result?.capabilityId,'capability mismatch');
  const pRef=previous.result?.scenarioRef,cRef=current.result?.scenarioRef;
  req(pRef?.scenarioId===cRef?.scenarioId&&pRef?.version===cRef?.version&&pRef?.scenarioDigest===cRef?.scenarioDigest,'scenario mismatch');
  const pv=previous.result.verdict,cv=current.result.verdict;
  const delta=ORDER[cv]===ORDER[pv]?'unchanged':ORDER[cv]>ORDER[pv]?'improved':'regressed';
  const base={
    schemaVersion:'rcl-replay-comparison-0.3',
    ledgerId:current.ledgerId,
    capabilityId:current.result.capabilityId,
    scenarioRef:cRef,
    previous:{bundleDigest:previous.bundleDigest,verdict:pv,admissible:previous.result.admissible,evaluatedAt:previous.result.evaluatedAt},
    current:{bundleDigest:current.bundleDigest,verdict:cv,admissible:current.result.admissible,evaluatedAt:current.result.evaluatedAt},
    delta,
    historicalTruthPromoted:false,
    currentAuthorityDerivedFromHistory:false
  };
  return {...base,comparisonDigest:sha256Object(base)};
}
