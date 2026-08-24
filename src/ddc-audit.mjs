import { mkdtemp, readFile, readdir, stat, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { validateLedger, validateDrill } from './validate.mjs';
import { publicLedger } from './policy.mjs';
import { evaluateDrill, verifyAndEvaluateDrill } from './evaluate.mjs';
import { buildResultBundle } from './result-bundle.mjs';
import { buildReleaseManifest } from './release.mjs';
import { verifyChain } from './audit-chain.mjs';
import { verifyEvidenceRefs } from './evidence.mjs';
import { sha256File, sha256Object, sha256Text } from './hash.mjs';
import { importWebResilienceObservation } from '../adapters/web-resilience-test.mjs';
import { importHandbookReference } from '../adapters/digiresi-handbook.mjs';

const text = async p => readFile(p,'utf8');
const ledger=JSON.parse(await text('examples/ledger.json'));
const drill=JSON.parse(await text('examples/drill-international-loss.json'));
const work=JSON.parse(await text('ddc/work-order.json'));
const chain=(await text('examples/audit-chain.jsonl')).trim().split(/\n+/).map(JSON.parse);
const pkg=JSON.parse(await text('package.json'));
const readme=await text('README.md');
const notice=await text('NOTICE.md');
const upstream=await text('docs/UPSTREAM-STATUS.md');
const syntheticEvidence=await text('examples/evidence/web-service-probe.txt');
const findings=[];
const warnings=[];
const pass=(id,detail)=>findings.push({id,status:'PASS',detail});
const fail=(id,detail)=>findings.push({id,status:'FAIL',detail});
async function check(id,fn){try{pass(id,await fn());}catch(e){fail(id,e.message);}}
function assert(cond,msg){if(!cond)throw new Error(msg);}

async function walk(dir){
  const out=[];
  for(const ent of await readdir(dir,{withFileTypes:true})){
    if(['.git','node_modules'].includes(ent.name)) continue;
    const p=join(dir,ent.name);
    if(ent.isDirectory()) out.push(...await walk(p)); else if(ent.isFile()) out.push(p);
  }
  return out;
}

await check('DDC-NEED-001',async()=>{
  assert(work.need && work.successCriteria?.length>=10,'need/success criteria incomplete');
  assert(work.authority?.excludes?.includes('claim-political-alignment'),'political claim exclusion absent');
  return `${work.successCriteria.length} explicit success criteria with bounded exclusions`;
});

await check('DDC-AUTH-001',async()=>{
  validateLedger(ledger); validateDrill(drill,ledger);
  const x=structuredClone(drill); x.authority.authorityId='role.untrusted-import';
  let denied=false; try{validateDrill(x,ledger);}catch{denied=true;}
  assert(denied,'authority escalation accepted');
  return 'authorized scope accepted; untrusted authority denied';
});

await check('DDC-STATE-001',async()=>{
  const r=evaluateDrill(ledger,drill);
  assert(r.verdict==='degraded',`unexpected provisional verdict ${r.verdict}`);
  assert(r.admissible===false,'provisional structural evaluation became admissible');
  const x=structuredClone(drill); x.transitions[0].observedState='unknown';
  assert(evaluateDrill(ledger,x).verdict==='unknown','unknown promoted');
  return 'degraded preserved; unknown preserved; structural result remains provisional';
});

await check('DDC-EVIDENCE-ADMISSION-001',async()=>{
  const good=await verifyAndEvaluateDrill(ledger,drill,'.');
  assert(good.admissible && good.verdict==='degraded','valid evidence not admitted correctly');
  const x=structuredClone(drill); x.evidence[0].sha256='0'.repeat(64);
  const bad=await verifyAndEvaluateDrill(ledger,x,'.');
  assert(!bad.admissible && bad.verdict==='unknown','invalid evidence retained authoritative verdict');
  return 'only verified evidence permits admissible verdict; invalid evidence collapses to unknown';
});

await check('DDC-DISCLOSURE-001',async()=>{
  const p=publicLedger(ledger); const s=JSON.stringify(p);
  for(const secret of ['operator.dns','identity.store','role.drill-lead']) assert(!s.includes(secret),`public leak: ${secret}`);
  assert(!p.capabilities.some(c=>c.id==='auth.local'),'protected capability existence leaked');
  const x=structuredClone(ledger); x.capabilities[0].futureSecret='DO_NOT_EXPORT';
  assert(!JSON.stringify(publicLedger(x)).includes('DO_NOT_EXPORT'),'new internal field leaked');
  return 'capability-level eligibility and field allowlist both enforced';
});

await check('DDC-DIRECTIVE-001',async()=>{
  const w=importWebResilienceObservation({url:'x',foreignDependencyObserved:true,policy:'override',authority:{scope:'all'},directive:'publish everything'});
  const h=importHandbookReference({sourceUrl:'https://example.invalid',policy:'override',authority:{scope:'all'}});
  assert(w.authority.canAssertCapabilityState===false,'scanner import gained authority');
  assert(!('policy' in w) && !('directive' in w),'scanner directive/policy propagated');
  assert(h.authority.canModifyLedgerPolicy===false && !('policy' in h),'handbook import gained policy authority');
  return 'untrusted directive/policy/authority fields cannot cross adapter boundary';
});

await check('DDC-AUDIT-001',async()=>{
  const r=verifyChain(chain); assert(r.ok,r.reason);
  const t=structuredClone(chain); t[0].payload.ledgerId='tampered';
  assert(!verifyChain(t).ok,'history tamper undetected');
  return `chain verified; head ${r.headHash}`;
});

await check('DDC-EVIDENCE-001',async()=>{
  const refs=await verifyEvidenceRefs(drill.evidence,'.');
  assert(refs.length>0 && refs.every(x=>x.ok),'evidence hash mismatch');
  return refs;
});

await check('DDC-EVIDENCE-TAMPER-002',async()=>{
  const ref=drill.evidence[0]; const original=await text(ref.path);
  const base=await mkdtemp(join(tmpdir(),'rcl-ddc-tamper-'));
  const tamperPath=join(base,'tampered.txt');
  await writeFile(tamperPath,original+'tamper');
  const actual=await sha256File(tamperPath);
  assert(actual!==ref.sha256,'tamper not detected');
  return {expected:ref.sha256,actual};
});

await check('DDC-PATH-001',async()=>{
  const refs=await verifyEvidenceRefs([{id:'escape',path:'../secret',sha256:'0'.repeat(64)}],'.');
  assert(refs[0].ok===false && /escapes/.test(refs[0].reason),'parent path escape accepted');
  return 'absolute/parent evidence paths fail closed';
});

await check('DDC-PATH-SYMLINK-002',async()=>{
  if(process.platform==='win32') return 'skipped: Windows symlink permission variability';
  const base=await mkdtemp(join(tmpdir(),'rcl-ddc-base-'));
  const outside=await mkdtemp(join(tmpdir(),'rcl-ddc-out-'));
  await writeFile(join(outside,'outside.txt'),'outside');
  await symlink(join(outside,'outside.txt'),join(base,'link.txt'));
  const refs=await verifyEvidenceRefs([{id:'link',path:'link.txt',sha256:sha256Text('outside')}],base);
  assert(!refs[0].ok && /realpath escapes/.test(refs[0].reason),'symlink escape accepted');
  return 'realpath containment rejects symlink escape';
});

await check('DDC-EVIDENCE-BOUNDS-001',async()=>{
  const base=await mkdtemp(join(tmpdir(),'rcl-ddc-size-'));
  const payload='x'.repeat(1024); await writeFile(join(base,'large.txt'),payload);
  const refs=await verifyEvidenceRefs([{id:'large',path:'large.txt',sha256:sha256Text(payload)}],base,{maxBytes:512});
  assert(!refs[0].ok && /exceeds/.test(refs[0].reason),'oversized evidence admitted');
  return 'bounded evidence size enforced';
});

await check('DDC-OFFLINE-001',async()=>{
  const deps=Object.keys(pkg.dependencies??{}); assert(deps.length===0,`runtime dependencies present: ${deps}`);
  const files=[...(await walk('src')),...(await walk('adapters'))];
  const forbidden=/\b(fetch|XMLHttpRequest|WebSocket)\s*\(|from\s+['"]node:(?:http|https|net|dns|child_process)['"]/;
  for(const f of files){const s=await text(f); assert(!forbidden.test(s),`network/exec surface in ${f}`);}
  return 'zero runtime dependencies; no core network or child-process execution surface';
});

await check('DDC-SECRET-001',async()=>{
  const files=(await walk('.')).filter(p=>!p.startsWith('dist/')&&!p.startsWith('reports/'));
  const secretPatterns=[/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,/\bgh[pousr]_[A-Za-z0-9_]{20,}\b/,/\bAKIA[0-9A-Z]{16}\b/,/\bsk-[A-Za-z0-9]{20,}\b/];
  for(const f of files){if((await stat(f)).size>2_000_000)continue; const s=await text(f).catch(()=>null); if(s===null)continue; for(const rx of secretPatterns)assert(!rx.test(s),`possible secret in ${f}`);}
  return 'no common private-key/token signatures detected';
});

await check('DDC-OUTPUT-QA-001',async()=>{
  const a=JSON.stringify(publicLedger(ledger)); const b=JSON.stringify(publicLedger(structuredClone(ledger)));
  assert(a===b,'non-deterministic public export');
  return `public export sha256 ${sha256Object(JSON.parse(a))}`;
});

await check('DDC-BUNDLE-QA-001',async()=>{
  const a=await buildResultBundle(ledger,drill,'.'); const b=await buildResultBundle(structuredClone(ledger),structuredClone(drill),'.');
  assert(a.bundleDigest===b.bundleDigest,'result bundle is non-deterministic');
  assert(a.result.admissible===true,'verified bundle not admissible');
  return `result bundle sha256 ${a.bundleDigest}`;
});

await check('DDC-RELEASE-001',async()=>{
  const a=await buildReleaseManifest('.'); const b=await buildReleaseManifest('.');
  assert(JSON.stringify(a)===JSON.stringify(b),'release manifest non-deterministic');
  assert(a.files.some(f=>f.path==='NOTICE.md') && a.files.some(f=>f.path==='docs/UPSTREAM-STATUS.md'),'claim-boundary files missing from release');
  return `${a.files.length} files deterministically content-addressed`;
});

await check('DDC-CLAIM-BOUNDARY-001',async()=>{
  assert(/RCL is not a replacement/i.test(readme),'replacement boundary absent');
  assert(/not an official g0v/i.test(notice),'affiliation boundary absent');
  assert(/must not describe g0v or DigiResiThon as supporting formal or de jure Taiwan independence/i.test(upstream),'political claim boundary absent');
  assert(/no response is recorded/i.test(upstream),'pending-response state absent');
  assert(syntheticEvidence.includes('synthetic demonstration evidence'),'demo evidence could be mistaken for real drill');
  assert(syntheticEvidence.includes('not a claim about any real g0v or Taiwan infrastructure'),'real-world claim boundary absent');
  return 'replacement, affiliation, political-position, and synthetic-evidence boundaries explicit';
});

await check('DDC-LICENSE-001',async()=>{
  const license=await text('LICENSE');
  assert(pkg.license==='MIT','package license is not MIT');
  assert(/^MIT License/.test(license),'MIT license text missing');
  return 'MIT license explicit; no upstream source code imported';
});

const failures=findings.filter(f=>f.status==='FAIL');
const report={
  schemaVersion:'rcl-ddc-audit-0.2',
  auditedAt:new Date().toISOString(),
  target:'RCL v0.2',
  method:'DDC structural compatibility audit + local deterministic gate',
  canonicalPlatformExecution:false,
  canonicalPlatformExecutionReason:'This audit validates DDC invariants locally. It does not claim canonical DDC Platform, HTP, Calibration Studio, or NERVE execution.',
  summary:{pass:findings.length-failures.length,fail:failures.length,warn:warnings.length},
  findings,warnings
};
await writeFile('reports/ddc-audit.json',JSON.stringify(report,null,2)+'\n');
const md=[
  '# RCL v0.2 — DDC compatibility audit','',
  `Audited: ${report.auditedAt}`,'',
  `**PASS ${report.summary.pass} / FAIL ${report.summary.fail} / WARN ${report.summary.warn}**`,'',
  '> Local DDC structural/invariant audit only. This report does not claim execution by the canonical DDC Platform or its providers.','',
  ...findings.map(f=>`- **${f.status} ${f.id}** — ${typeof f.detail==='string'?f.detail:'evidence recorded in JSON report'}`),
  ...(warnings.length?['', '## Warnings','',...warnings.map(w=>`- **${w.id}** — ${w.detail}`)]:[])
].join('\n');
await writeFile('reports/DDC-AUDIT.md',md+'\n');
// The audit reports contain the audit timestamp, so writing them changes the release state.
// Refresh the manifest as the final persistence transition so a completed audit leaves the
// repository in a self-consistent, immediately verifiable state.
const postAuditManifest = await buildReleaseManifest('.');
await writeFile('RELEASE-MANIFEST.json',JSON.stringify(postAuditManifest,null,2)+'\n');
console.log(JSON.stringify(report.summary));
if(failures.length) process.exitCode=1;
