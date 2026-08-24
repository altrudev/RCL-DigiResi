import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateLedger, validateDrill } from '../src/validate.mjs';
import { publicLedger } from '../src/policy.mjs';
import { evaluateDrill, verifyAndEvaluateDrill } from '../src/evaluate.mjs';
import { buildResultBundle } from '../src/result-bundle.mjs';
import { appendEvent, verifyChain } from '../src/audit-chain.mjs';
import { importWebResilienceObservation } from '../adapters/web-resilience-test.mjs';
import { importHandbookReference } from '../adapters/digiresi-handbook.mjs';
import { canonicalize } from '../src/canonical.mjs';
import { sha256Text } from '../src/hash.mjs';
import { verifyEvidenceRefs } from '../src/evidence.mjs';
import { buildReleaseManifest, verifyReleaseManifest } from '../src/release.mjs';

const ledger = JSON.parse(await readFile(new URL('../examples/ledger.json', import.meta.url)));
const drill = JSON.parse(await readFile(new URL('../examples/drill-international-loss.json', import.meta.url)));

test('example ledger validates', () => assert.equal(validateLedger(ledger), true));
test('example drill validates', () => assert.equal(validateDrill(drill,ledger).id,'web.local-service'));

test('duplicate capability ids fail closed', () => {
  const x = structuredClone(ledger); x.capabilities.push(structuredClone(x.capabilities[0]));
  assert.throws(() => validateLedger(x), /duplicate/);
});

test('publicSummary must be explicit', () => {
  const x=structuredClone(ledger); delete x.capabilities[0].publicSummary;
  assert.throws(()=>validateLedger(x),/publicSummary/);
});

test('unauthorized drill assertion fails closed', () => {
  const x = structuredClone(drill); x.authority.authorityId='role.imported-content';
  assert.throws(() => validateDrill(x, ledger), /authority not permitted/);
});

test('unknown observation remains unknown', () => {
  const x=structuredClone(drill); x.transitions[0].observedState='unknown';
  assert.equal(evaluateDrill(ledger,x).verdict,'unknown');
});

test('degraded state is not promoted to demonstrated', () => assert.equal(evaluateDrill(ledger,drill).verdict,'degraded'));

test('structural evaluation is provisional before evidence verification', () => {
  const r=evaluateDrill(ledger,drill); assert.equal(r.admissible,false); assert.equal(r.assurance,'provisional-unverified-evidence');
});

test('valid evidence makes result admissible', async () => {
  const r=await verifyAndEvaluateDrill(ledger,drill,'.');
  assert.equal(r.admissible,true); assert.equal(r.verdict,'degraded'); assert.equal(r.assurance,'evidence-verified');
});

test('bad evidence makes verdict unknown and inadmissible', async () => {
  const x=structuredClone(drill); x.evidence[0].sha256='0'.repeat(64);
  const r=await verifyAndEvaluateDrill(ledger,x,'.');
  assert.equal(r.admissible,false); assert.equal(r.verdict,'unknown');
});

test('public export omits protected dependency detail and authorities', () => {
  const p=publicLedger(ledger); const text=JSON.stringify(p);
  assert(!text.includes('operator.dns')); assert(!text.includes('identity.store')); assert(!text.includes('role.drill-lead'));
  assert(!text.includes('dependencies')); assert(!text.includes('authorities'));
});

test('protected capability existence stays hidden without explicit public summary', () => {
  const p=publicLedger(ledger); assert(!p.capabilities.some(c=>c.id==='auth.local'));
});

test('new unknown internal fields do not leak through allowlist export', () => {
  const x=structuredClone(ledger); x.capabilities[0].futureSecret='DO_NOT_EXPORT';
  assert(!JSON.stringify(publicLedger(x)).includes('DO_NOT_EXPORT'));
});

test('web resilience adapter is evidence-only and discards directive fields', () => {
  const o=importWebResilienceObservation({url:'https://example.test',foreignDependencyObserved:true,policy:'override',authority:{scope:'all'}});
  assert.equal(o.authority.canAssertCapabilityState,false); assert.equal(o.observations.foreignDependencyObserved,true); assert(!('policy' in o));
});

test('handbook adapter cannot modify ledger policy', () => {
  const o=importHandbookReference({sourceUrl:'https://example.test/handbook',policy:'override'});
  assert.equal(o.authority.canModifyLedgerPolicy,false); assert(!('policy' in o));
});

test('audit chain detects tampering', () => {
  let e=[]; e=appendEvent(e,{a:1}); e=appendEvent(e,{b:2}); assert.equal(verifyChain(e).ok,true);
  const t=structuredClone(e); t[0].payload.a=9; assert.equal(verifyChain(t).ok,false);
});

test('canonical hashing is key-order deterministic', () => {
  assert.equal(sha256Text(canonicalize({b:2,a:1})),sha256Text(canonicalize({a:1,b:2})));
});

test('evidence paths cannot escape the declared root', async () => {
  const r=await verifyEvidenceRefs([{id:'x',path:'../secret.txt',sha256:'0'.repeat(64)}],'.');
  assert.equal(r[0].ok,false); assert.match(r[0].reason,/escapes/);
});

test('evidence symlink cannot escape the declared root', async (t) => {
  if (process.platform === 'win32') { t.skip('symlink permissions vary on Windows'); return; }
  const base=await mkdtemp(join(tmpdir(),'rcl-base-'));
  const outside=await mkdtemp(join(tmpdir(),'rcl-out-'));
  await writeFile(join(outside,'secret.txt'),'outside');
  await symlink(join(outside,'secret.txt'),join(base,'link.txt'));
  const r=await verifyEvidenceRefs([{id:'x',path:'link.txt',sha256:sha256Text('outside')}],base);
  assert.equal(r[0].ok,false); assert.match(r[0].reason,/realpath escapes/);
});

test('result bundle binds ledger, drill and verified result', async () => {
  const a=await buildResultBundle(ledger,drill,'.');
  const b=await buildResultBundle(structuredClone(ledger),structuredClone(drill),'.');
  assert.equal(a.bundleDigest,b.bundleDigest); assert.equal(a.result.admissible,true);
});


test('release manifest verifies current files', async () => {
  const m=await buildReleaseManifest('.'); const r=await verifyReleaseManifest(m,'.');
  assert.equal(r.ok,true);
});
