import { readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validateLedger, validateDrill } from './validate.mjs';
import { validateScenarioCatalog } from './scenario.mjs';
import { publicLedger, communityLedger } from './policy.mjs';
import { verifyAndEvaluateDrill } from './evaluate.mjs';
import { verifyChain } from './audit-chain.mjs';
import { buildResultBundle } from './result-bundle.mjs';
import { buildReleaseManifest, verifyReleaseManifest } from './release.mjs';
import { exportEvidenceBundle, importEvidenceBundle, verifyEvidenceBundle } from './evidence-bundle.mjs';
import { compareResultBundles } from './replay.mjs';

async function json(path) { return JSON.parse(await readFile(path, 'utf8')); }
async function atomicJson(path, value) { const tmp = `${path}.tmp-${process.pid}`; await writeFile(tmp, JSON.stringify(value, null, 2) + '\n', {mode:0o600}); await rename(tmp,path); }
const args=process.argv.slice(2), cmd=args[0];
try {
  if (cmd === 'validate') { validateLedger(await json(args[1])); console.log('VALID'); }
  else if (cmd === 'validate-scenarios') { validateScenarioCatalog(await json(args[1])); console.log('VALID'); }
  else if (cmd === 'validate-drill') { const ledger=await json(args[1]),catalog=await json(args[2]); validateLedger(ledger); validateDrill(await json(args[3]),ledger,catalog); console.log('VALID'); }
  else if (cmd === 'export-public' || cmd==='export-community') { const ledger=await json(args[1]); validateLedger(ledger); const out=cmd==='export-public'?publicLedger(ledger):communityLedger(ledger); await atomicJson(args[2],out); console.log(resolve(args[2])); }
  else if (cmd === 'evaluate') { const ledger=await json(args[1]),catalog=await json(args[2]); validateLedger(ledger); validateScenarioCatalog(catalog); const result=await verifyAndEvaluateDrill(ledger,catalog,await json(args[3]),args[4]??'.'); console.log(JSON.stringify(result,null,2)); if(!result.admissible)process.exitCode=3; }
  else if (cmd === 'bundle-result') { const ledger=await json(args[1]),catalog=await json(args[2]),drill=await json(args[3]); validateLedger(ledger); validateScenarioCatalog(catalog); const out=await buildResultBundle(ledger,catalog,drill,args[5]??'.'); await atomicJson(args[4],out); console.log(resolve(args[4])); if(!out.result.admissible)process.exitCode=3; }
  else if (cmd === 'export-evidence') { const drill=await json(args[1]); const out=await exportEvidenceBundle(drill.evidence,args[2]??'.'); await atomicJson(args[3],out); console.log(resolve(args[3])); }
  else if (cmd === 'verify-evidence-bundle') { verifyEvidenceBundle(await json(args[1])); console.log('VALID'); }
  else if (cmd === 'import-evidence') { const result=await importEvidenceBundle(await json(args[1]),args[2]); console.log(JSON.stringify(result)); }
  else if (cmd === 'compare-replay') { const out=compareResultBundles(await json(args[1]),await json(args[2])); if(args[3]){await atomicJson(args[3],out);console.log(resolve(args[3]));}else console.log(JSON.stringify(out,null,2)); }
  else if (cmd === 'verify-chain') { const lines=(await readFile(args[1],'utf8')).trim().split(/\n+/).filter(Boolean).map(JSON.parse); const result=verifyChain(lines); if(!result.ok)process.exitCode=2; console.log(JSON.stringify(result)); }
  else if (cmd === 'manifest') { const out=await buildReleaseManifest('.'); await atomicJson(args[1],out); console.log(resolve(args[1])); }
  else if (cmd === 'verify-manifest') { const result=await verifyReleaseManifest(await json(args[1]),args[2]??'.'); console.log(JSON.stringify(result)); if(!result.ok)process.exitCode=2; }
  else { console.error('usage: validate <ledger> | validate-scenarios <catalog> | validate-drill <ledger> <catalog> <drill> | export-public|export-community <ledger> <out> | evaluate <ledger> <catalog> <drill> [evidence-root] | bundle-result <ledger> <catalog> <drill> <out> [evidence-root] | export-evidence <drill> <evidence-root> <out> | verify-evidence-bundle <bundle> | import-evidence <bundle> <dest-root> | compare-replay <previous-bundle> <current-bundle> [out] | verify-chain <jsonl> | manifest <out> | verify-manifest <manifest> [root]'); process.exitCode=2; }
} catch (e) { console.error(e.message); process.exitCode=1; }
