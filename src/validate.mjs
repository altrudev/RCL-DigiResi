import { assertDisclosure } from './policy.mjs';
import { validateAuthorityRegistry, resolveAuthorityGrant } from './authority.mjs';
import { resolveScenario } from './scenario.mjs';

const ID = /^[a-z0-9][a-z0-9._:-]{1,127}$/;
const STATES = new Set(['available','degraded','failed','unknown']);
function req(cond, msg) { if (!cond) throw new Error(msg); }
function reqId(value, where) { req(typeof value === 'string' && ID.test(value), `${where}: invalid id`); }

export function validateLedger(ledger) {
  req(ledger && typeof ledger === 'object' && !Array.isArray(ledger), 'ledger must be object');
  req(ledger.schemaVersion === 'rcl-0.3', 'schemaVersion must be rcl-0.3');
  reqId(ledger.ledgerId, 'ledgerId');
  req(Array.isArray(ledger.capabilities) && ledger.capabilities.length > 0, 'capabilities required');
  const ids = new Set();
  for (const [i, c] of ledger.capabilities.entries()) {
    const w = `capabilities[${i}]`;
    reqId(c.id, `${w}.id`); req(!ids.has(c.id), `${w}: duplicate id ${c.id}`); ids.add(c.id);
    req(typeof c.name === 'string' && c.name.trim().length > 0, `${w}.name required`);
    req(typeof c.purpose === 'string' && c.purpose.trim().length > 0, `${w}.purpose required`);
    req(['critical','high','medium','low'].includes(c.criticality), `${w}.criticality invalid`);
    assertDisclosure(c.disclosure ?? 'protected');
    req(typeof c.publicSummary === 'boolean', `${w}.publicSummary boolean required`);
    req(typeof c.communitySummary === 'boolean', `${w}.communitySummary boolean required`);
    req(Array.isArray(c.publicDependencyClasses), `${w}.publicDependencyClasses must be array`);
    req(Array.isArray(c.dependencies), `${w}.dependencies must be array`);
    for (const [j, d] of c.dependencies.entries()) {
      reqId(d.id, `${w}.dependencies[${j}].id`); req(typeof d.class === 'string' && d.class.length > 0, `${w}.dependencies[${j}].class required`); assertDisclosure(d.disclosure ?? 'protected');
    }
    req(Array.isArray(c.operatingModes) && c.operatingModes.length > 0, `${w}.operatingModes required`);
    req(c.authorities === undefined, `${w}.authorities deprecated: use authorityRegistry`);
  }
  validateAuthorityRegistry(ledger.authorityRegistry,ids);
  return true;
}

export function validateDrill(drill, ledger, catalog) {
  req(drill && typeof drill === 'object' && !Array.isArray(drill), 'drill must be object');
  req(drill.schemaVersion === 'rcl-drill-0.3', 'drill schemaVersion invalid');
  reqId(drill.drillId, 'drillId'); reqId(drill.capabilityId, 'capabilityId');
  const cap = ledger.capabilities.find(c => c.id === drill.capabilityId); req(cap, `unknown capability ${drill.capabilityId}`);
  req(typeof drill.observedAt==='string'&&Number.isFinite(Date.parse(drill.observedAt)),'observedAt required');
  const scenario=resolveScenario(catalog,drill.scenarioRef);
  resolveAuthorityGrant(ledger,drill.authority,cap.id,drill.observedAt);
  req(drill.safety&&typeof drill.safety==='object','drill safety required');
  req(drill.safety.boundedToScenario===true,'drill must acknowledge scenario safety bounds');
  req(typeof drill.safety.stopConditionTriggered==='boolean','drill safety stopConditionTriggered boolean required');
  req(typeof drill.safety.executionStopped==='boolean','drill safety executionStopped boolean required');
  if(drill.safety.stopConditionTriggered) req(drill.safety.executionStopped===true,'triggered stop condition requires executionStopped');
  req(Array.isArray(drill.transitions) && drill.transitions.length === scenario.injectedFailures.length, 'transitions must cover scenario injected failures exactly');
  const seen=new Set();
  for (const [i, t] of drill.transitions.entries()) {
    reqId(t.injectionId,`transition ${i}.injectionId`); req(!seen.has(t.injectionId),`transition ${i}: duplicate injectionId`); seen.add(t.injectionId);
    const injection=scenario.injectedFailures.find(f=>f.id===t.injectionId); req(injection,`transition ${i}: unknown scenario injection ${t.injectionId}`);
    req(typeof t.from === 'string' && t.from.length > 0, `transition ${i}: from required`);
    req(t.event===injection.event,`transition ${i}: event differs from scenario catalog`);
    req(t.expectedState===injection.expectedState,`transition ${i}: expectedState differs from scenario catalog`);
    req(STATES.has(t.expectedState), `transition ${i}: expectedState invalid`);
    if (t.observedState !== undefined && t.observedState !== null) req(STATES.has(t.observedState), `transition ${i}: observedState invalid`);
  }
  req(Array.isArray(drill.evidence), 'evidence required');
  const evIds = new Set();
  for (const [i, e] of drill.evidence.entries()) {
    reqId(e.id, `evidence[${i}].id`); req(!evIds.has(e.id), `evidence[${i}]: duplicate id ${e.id}`); evIds.add(e.id);
    req(typeof e.path === 'string' && e.path.length > 0, `evidence[${i}].path required`); req(/^[a-f0-9]{64}$/.test(e.sha256), `evidence[${i}].sha256 invalid`); assertDisclosure(e.disclosure ?? 'protected');
  }
  return {capability:cap,scenario};
}
