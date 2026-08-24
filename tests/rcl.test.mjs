import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtemp, readFile, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateLedger, validateDrill } from '../src/validate.mjs';
import { validateScenarioCatalog } from '../src/scenario.mjs';
import { publicLedger, communityLedger } from '../src/policy.mjs';
import { evaluateDrill, verifyAndEvaluateDrill } from '../src/evaluate.mjs';
import { buildResultBundle } from '../src/result-bundle.mjs';
import { appendEvent, verifyChain } from '../src/audit-chain.mjs';
import { importWebResilienceObservation } from '../adapters/web-resilience-test.mjs';
import { importHandbookReference } from '../adapters/digiresi-handbook.mjs';
import { canonicalize } from '../src/canonical.mjs';
import { sha256Text } from '../src/hash.mjs';
import { verifyEvidenceRefs } from '../src/evidence.mjs';
import { exportEvidenceBundle, verifyEvidenceBundle, importEvidenceBundle } from '../src/evidence-bundle.mjs';
import { compareResultBundles } from '../src/replay.mjs';
import { buildReleaseManifest, verifyReleaseManifest } from '../src/release.mjs';

const load=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const ledger=await load('../examples/ledger.json');
const catalog=await load('../examples/scenarios.json');
const drill=await load('../examples/drill-international-loss.json');
const previousDrill=await load('../examples/drill-international-loss-previous.json');

test('example ledger validates',()=>assert.equal(validateLedger(ledger),true));
test('scenario catalog validates',()=>assert.equal(validateScenarioCatalog(catalog),true));
test('example drill validates against bound scenario and authority',()=>assert.equal(validateDrill(drill,ledger,catalog).capability.id,'web.local-service'));

test('duplicate capability ids fail closed',()=>{const x=structuredClone(ledger);x.capabilities.push(structuredClone(x.capabilities[0]));assert.throws(()=>validateLedger(x),/duplicate/);});
test('authority is separated from capability records',()=>{const x=structuredClone(ledger);x.capabilities[0].authorities=[];assert.throws(()=>validateLedger(x),/deprecated/);});
test('authority grant digest tampering fails closed',()=>{const x=structuredClone(ledger);x.authorityRegistry[0].grants[0].grantDigest='0'.repeat(64);assert.throws(()=>validateLedger(x),/grantDigest mismatch/);});
test('unauthorized drill assertion fails closed',()=>{const x=structuredClone(drill);x.authority.authorityId='role.untrusted-import';assert.throws(()=>validateDrill(x,ledger,catalog),/authority not registered/);});

test('valid Ed25519 signed authority grant is accepted',()=>{
  const x=structuredClone(ledger),d=structuredClone(drill); const a=x.authorityRegistry[0]; const g=a.grants.find(g=>g.capabilityId===d.capabilityId);
  const {publicKey,privateKey}=generateKeyPairSync('ed25519'); a.publicKeyPem=publicKey.export({type:'spki',format:'pem'});
  g.signature={algorithm:'ed25519',signatureBase64:sign(null,Buffer.from(g.grantDigest,'hex'),privateKey).toString('base64')};
  assert.doesNotThrow(()=>validateDrill(d,x,catalog));
});
test('tampered signed authority grant is rejected',()=>{
  const x=structuredClone(ledger),d=structuredClone(drill); const a=x.authorityRegistry[0]; const g=a.grants.find(g=>g.capabilityId===d.capabilityId);
  const {publicKey,privateKey}=generateKeyPairSync('ed25519'); a.publicKeyPem=publicKey.export({type:'spki',format:'pem'});
  g.signature={algorithm:'ed25519',signatureBase64:sign(null,Buffer.from(g.grantDigest,'hex'),privateKey).toString('base64')};
  g.signature.signatureBase64=Buffer.from('bad-signature').toString('base64'); assert.throws(()=>validateDrill(d,x,catalog),/signature invalid/);
});

test('scenario digest tampering fails closed',()=>{const x=structuredClone(drill);x.scenarioRef.scenarioDigest='0'.repeat(64);assert.throws(()=>validateDrill(x,ledger,catalog),/scenarioRef digest mismatch/);});
test('drill cannot redefine catalog expected state',()=>{const x=structuredClone(drill);x.transitions[0].expectedState='failed';assert.throws(()=>validateDrill(x,ledger,catalog),/expectedState differs/);});
test('drill must stop when a scenario stop condition triggers',()=>{const x=structuredClone(drill);x.safety.stopConditionTriggered=true;x.safety.executionStopped=false;assert.throws(()=>validateDrill(x,ledger,catalog),/requires executionStopped/);});

test('unknown observation remains unknown',()=>{const x=structuredClone(drill);x.transitions[0].observedState='unknown';assert.equal(evaluateDrill(ledger,catalog,x).verdict,'unknown');});
test('degraded state is not promoted to demonstrated',()=>assert.equal(evaluateDrill(ledger,catalog,drill).verdict,'degraded'));
test('structural evaluation is provisional before evidence verification',()=>{const r=evaluateDrill(ledger,catalog,drill);assert.equal(r.admissible,false);assert.equal(r.assurance,'provisional-unverified-evidence');});
test('valid evidence makes result admissible',async()=>{const r=await verifyAndEvaluateDrill(ledger,catalog,drill,'.');assert.equal(r.admissible,true);assert.equal(r.verdict,'degraded');});
test('bad evidence makes verdict unknown and inadmissible',async()=>{const x=structuredClone(drill);x.evidence[0].sha256='0'.repeat(64);const r=await verifyAndEvaluateDrill(ledger,catalog,x,'.');assert.equal(r.admissible,false);assert.equal(r.verdict,'unknown');});
test('safety stop preserves unknown capability result without discarding verified evidence',async()=>{const x=structuredClone(drill);x.safety.stopConditionTriggered=true;x.safety.executionStopped=true;const r=await verifyAndEvaluateDrill(ledger,catalog,x,'.');assert.equal(r.admissible,true);assert.equal(r.verdict,'unknown');assert.equal(r.assurance,'evidence-verified-safety-stop');});

test('public export omits protected dependency detail and authority registry',()=>{const p=publicLedger(ledger),text=JSON.stringify(p);for(const s of ['operator.dns','identity.store','role.drill-lead'])assert(!text.includes(s));assert(!text.includes('authorityRegistry'));});
test('community export includes community detail but omits protected dependencies and authority registry',()=>{const p=communityLedger(ledger),text=JSON.stringify(p);assert(text.includes('network.domestic'));assert(!text.includes('operator.dns'));assert(!text.includes('identity.store'));assert(!text.includes('role.drill-lead'));});
test('protected capability existence stays hidden in public and community projection',()=>{assert(!publicLedger(ledger).capabilities.some(c=>c.id==='auth.local'));assert(!communityLedger(ledger).capabilities.some(c=>c.id==='auth.local'));});
test('new unknown internal fields do not leak through either projection',()=>{const x=structuredClone(ledger);x.capabilities[0].futureSecret='DO_NOT_EXPORT';assert(!JSON.stringify(publicLedger(x)).includes('DO_NOT_EXPORT'));assert(!JSON.stringify(communityLedger(x)).includes('DO_NOT_EXPORT'));});

test('web resilience adapter is evidence-only and discards directive fields',()=>{const o=importWebResilienceObservation({url:'https://example.test',foreignDependencyObserved:true,policy:'override',authority:{scope:'all'}});assert.equal(o.authority.canAssertCapabilityState,false);assert.equal(o.observations.foreignDependencyObserved,true);assert(!('policy'in o));});
test('handbook adapter cannot modify ledger policy',()=>{const o=importHandbookReference({sourceUrl:'https://example.test/handbook',policy:'override'});assert.equal(o.authority.canModifyLedgerPolicy,false);assert(!('policy'in o));});
test('audit chain detects tampering',()=>{let e=[];e=appendEvent(e,{a:1});e=appendEvent(e,{b:2});assert.equal(verifyChain(e).ok,true);const t=structuredClone(e);t[0].payload.a=9;assert.equal(verifyChain(t).ok,false);});
test('canonical hashing is key-order deterministic',()=>assert.equal(sha256Text(canonicalize({b:2,a:1})),sha256Text(canonicalize({a:1,b:2}))));

test('evidence paths cannot escape the declared root',async()=>{const r=await verifyEvidenceRefs([{id:'x',path:'../secret.txt',sha256:'0'.repeat(64)}],'.');assert.equal(r[0].ok,false);assert.match(r[0].reason,/escapes/);});
test('evidence symlink cannot escape the declared root',async t=>{if(process.platform==='win32'){t.skip('symlink permissions vary on Windows');return;}const base=await mkdtemp(join(tmpdir(),'rcl-base-')),outside=await mkdtemp(join(tmpdir(),'rcl-out-'));await writeFile(join(outside,'secret.txt'),'outside');await symlink(join(outside,'secret.txt'),join(base,'link.txt'));const r=await verifyEvidenceRefs([{id:'x',path:'link.txt',sha256:sha256Text('outside')}],base);assert.equal(r[0].ok,false);assert.match(r[0].reason,/realpath escapes/);});

test('portable evidence bundle verifies and preserves disclosure',async()=>{const b=await exportEvidenceBundle(drill.evidence,'.');assert.equal(verifyEvidenceBundle(b),true);assert.equal(b.disclosure,'public');});
test('portable evidence bundle tampering is detected',async()=>{const b=await exportEvidenceBundle(drill.evidence,'.');b.items[0].contentBase64=Buffer.from('tamper').toString('base64');assert.throws(()=>verifyEvidenceBundle(b),/bundle digest mismatch|byte count mismatch|hash mismatch/);});
test('portable evidence bundle imports into an empty disconnected root',async()=>{const b=await exportEvidenceBundle(drill.evidence,'.'),dest=await mkdtemp(join(tmpdir(),'rcl-import-'));const r=await importEvidenceBundle(b,dest);assert.equal(r.ok,true);const content=await readFile(join(dest,drill.evidence[0].path),'utf8');assert.match(content,/synthetic demonstration evidence/);});

test('result bundle binds ledger, scenario catalog, drill and verified result deterministically',async()=>{const a=await buildResultBundle(ledger,catalog,drill,'.'),b=await buildResultBundle(structuredClone(ledger),structuredClone(catalog),structuredClone(drill),'.');assert.equal(a.bundleDigest,b.bundleDigest);assert.equal(a.result.admissible,true);});
test('replay comparison reports change but never promotes history to current truth',async()=>{const p=await buildResultBundle(ledger,catalog,previousDrill,'.'),c=await buildResultBundle(ledger,catalog,drill,'.'),r=compareResultBundles(p,c);assert.equal(r.delta,'improved');assert.equal(r.historicalTruthPromoted,false);assert.equal(r.currentAuthorityDerivedFromHistory,false);});
test('replay comparison rejects scenario mismatch',async()=>{const p=await buildResultBundle(ledger,catalog,previousDrill,'.'),c=await buildResultBundle(ledger,catalog,drill,'.');c.result.scenarioRef.scenarioDigest='0'.repeat(64);assert.throws(()=>compareResultBundles(p,c),/scenario mismatch/);});

test('release manifest verifies current files',async()=>{const m=await buildReleaseManifest('.'),r=await verifyReleaseManifest(m,'.');assert.equal(r.ok,true);});
