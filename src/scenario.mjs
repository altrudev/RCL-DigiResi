import { sha256Object } from './hash.mjs';

const ID=/^[a-z0-9][a-z0-9._:-]{1,127}$/;
const STATES=new Set(['available','degraded','failed','unknown']);
function req(c,m){if(!c)throw new Error(m);}
function reqId(v,w){req(typeof v==='string'&&ID.test(v),`${w}: invalid id`);}

export function scenarioDigest(scenario){
  const copy=structuredClone(scenario);
  delete copy.scenarioDigest;
  return sha256Object(copy);
}

export function validateScenarioCatalog(catalog){
  req(catalog&&typeof catalog==='object'&&!Array.isArray(catalog),'scenario catalog must be object');
  req(catalog.schemaVersion==='rcl-scenario-catalog-0.3','scenario catalog schemaVersion invalid');
  reqId(catalog.catalogId,'catalogId');
  req(Array.isArray(catalog.scenarios)&&catalog.scenarios.length>0,'scenarios required');
  const keys=new Set();
  for(const [i,s] of catalog.scenarios.entries()){
    const w=`scenarios[${i}]`;
    reqId(s.scenarioId,`${w}.scenarioId`);
    req(typeof s.version==='string'&&/^\d+\.\d+\.\d+$/.test(s.version),`${w}.version semver required`);
    const key=`${s.scenarioId}@${s.version}`; req(!keys.has(key),`${w}: duplicate ${key}`); keys.add(key);
    req(typeof s.name==='string'&&s.name.trim(),`${w}.name required`);
    for(const field of ['preconditions','injectedFailures','stopConditions','recoveryCriteria']) req(Array.isArray(s[field])&&s[field].length>0,`${w}.${field} required`);
    req(s.safetyBounds&&typeof s.safetyBounds==='object',`${w}.safetyBounds required`);
    req(Number.isFinite(s.safetyBounds.maxDurationSeconds)&&s.safetyBounds.maxDurationSeconds>0,`${w}.safetyBounds.maxDurationSeconds invalid`);
    req(Array.isArray(s.safetyBounds.prohibitedActions),`${w}.safetyBounds.prohibitedActions required`);
    const injectionIds=new Set();
    for(const [j,f] of s.injectedFailures.entries()){
      reqId(f.id,`${w}.injectedFailures[${j}].id`); req(!injectionIds.has(f.id),`${w}: duplicate injected failure ${f.id}`); injectionIds.add(f.id);
      req(typeof f.event==='string'&&f.event.length>0,`${w}.injectedFailures[${j}].event required`);
      req(STATES.has(f.expectedState),`${w}.injectedFailures[${j}].expectedState invalid`);
    }
    const digest=scenarioDigest(s);
    req(/^[a-f0-9]{64}$/.test(s.scenarioDigest??''),`${w}.scenarioDigest required`);
    req(s.scenarioDigest===digest,`${w}.scenarioDigest mismatch`);
  }
  return true;
}

export function resolveScenario(catalog,ref){
  validateScenarioCatalog(catalog);
  req(ref&&typeof ref==='object','scenarioRef required');
  reqId(ref.scenarioId,'scenarioRef.scenarioId');
  req(typeof ref.version==='string'&&ref.version.length>0,'scenarioRef.version required');
  req(/^[a-f0-9]{64}$/.test(ref.scenarioDigest??''),'scenarioRef.scenarioDigest invalid');
  const scenario=catalog.scenarios.find(s=>s.scenarioId===ref.scenarioId&&s.version===ref.version);
  req(scenario,`scenario not found: ${ref.scenarioId}@${ref.version}`);
  req(scenario.scenarioDigest===ref.scenarioDigest,'scenarioRef digest mismatch');
  return scenario;
}
