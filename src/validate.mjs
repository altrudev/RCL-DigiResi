import { assertDisclosure } from './policy.mjs';

const ID = /^[a-z0-9][a-z0-9._:-]{1,127}$/;
const STATES = new Set(['available','degraded','failed','unknown']);
function req(cond, msg) { if (!cond) throw new Error(msg); }
function reqId(value, where) { req(typeof value === 'string' && ID.test(value), `${where}: invalid id`); }

export function validateLedger(ledger) {
  req(ledger && typeof ledger === 'object' && !Array.isArray(ledger), 'ledger must be object');
  req(ledger.schemaVersion === 'rcl-0.2', 'schemaVersion must be rcl-0.2');
  reqId(ledger.ledgerId, 'ledgerId');
  req(Array.isArray(ledger.capabilities) && ledger.capabilities.length > 0, 'capabilities required');
  const ids = new Set();
  for (const [i, c] of ledger.capabilities.entries()) {
    const w = `capabilities[${i}]`;
    reqId(c.id, `${w}.id`);
    req(!ids.has(c.id), `${w}: duplicate id ${c.id}`);
    ids.add(c.id);
    req(typeof c.name === 'string' && c.name.trim().length > 0, `${w}.name required`);
    req(typeof c.purpose === 'string' && c.purpose.trim().length > 0, `${w}.purpose required`);
    req(['critical','high','medium','low'].includes(c.criticality), `${w}.criticality invalid`);
    assertDisclosure(c.disclosure ?? 'protected');
    req(typeof c.publicSummary === 'boolean', `${w}.publicSummary boolean required`);
    req(Array.isArray(c.publicDependencyClasses), `${w}.publicDependencyClasses must be array`);
    req(Array.isArray(c.dependencies), `${w}.dependencies must be array`);
    for (const [j, d] of c.dependencies.entries()) {
      reqId(d.id, `${w}.dependencies[${j}].id`);
      req(typeof d.class === 'string' && d.class.length > 0, `${w}.dependencies[${j}].class required`);
      assertDisclosure(d.disclosure ?? 'protected');
    }
    req(Array.isArray(c.operatingModes) && c.operatingModes.length > 0, `${w}.operatingModes required`);
    req(Array.isArray(c.authorities) && c.authorities.length > 0, `${w}.authorities required`);
    for (const [j, a] of c.authorities.entries()) {
      reqId(a.authorityId, `${w}.authorities[${j}].authorityId`);
      req(Array.isArray(a.scopes) && a.scopes.length > 0, `${w}.authorities[${j}] scopes required`);
      for (const scope of a.scopes) req(typeof scope === 'string' && scope.length > 0, `${w}.authorities[${j}] invalid scope`);
    }
  }
  return true;
}

export function validateDrill(drill, ledger) {
  req(drill && typeof drill === 'object' && !Array.isArray(drill), 'drill must be object');
  req(drill.schemaVersion === 'rcl-drill-0.2', 'drill schemaVersion invalid');
  reqId(drill.drillId, 'drillId');
  reqId(drill.capabilityId, 'capabilityId');
  req(typeof drill.scenario === 'string' && drill.scenario.length > 0, 'scenario required');
  const cap = ledger.capabilities.find(c => c.id === drill.capabilityId);
  req(cap, `unknown capability ${drill.capabilityId}`);
  req(drill.authority && typeof drill.authority === 'object', 'drill authority required');
  reqId(drill.authority.authorityId, 'drill.authority.authorityId');
  req(typeof drill.authority.scope === 'string' && drill.authority.scope.length > 0, 'drill authority scope required');
  const authority = cap.authorities.find(a => a.authorityId === drill.authority.authorityId);
  req(authority && authority.scopes.includes(drill.authority.scope), 'authority not permitted for capability/scope');
  req(Array.isArray(drill.transitions) && drill.transitions.length > 0, 'transitions required');
  for (const [i, t] of drill.transitions.entries()) {
    req(typeof t.from === 'string' && t.from.length > 0, `transition ${i}: from required`);
    req(typeof t.event === 'string' && t.event.length > 0, `transition ${i}: event required`);
    req(STATES.has(t.expectedState), `transition ${i}: expectedState invalid`);
    if (t.observedState !== undefined && t.observedState !== null) req(STATES.has(t.observedState), `transition ${i}: observedState invalid`);
  }
  req(Array.isArray(drill.evidence), 'evidence required');
  const evIds = new Set();
  for (const [i, e] of drill.evidence.entries()) {
    reqId(e.id, `evidence[${i}].id`);
    req(!evIds.has(e.id), `evidence[${i}]: duplicate id ${e.id}`);
    evIds.add(e.id);
    req(typeof e.path === 'string' && e.path.length > 0, `evidence[${i}].path required`);
    req(/^[a-f0-9]{64}$/.test(e.sha256), `evidence[${i}].sha256 invalid`);
    assertDisclosure(e.disclosure ?? 'protected');
  }
  return cap;
}
