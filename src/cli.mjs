import { readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validateLedger, validateDrill } from './validate.mjs';
import { publicLedger } from './policy.mjs';
import { verifyAndEvaluateDrill } from './evaluate.mjs';
import { verifyChain } from './audit-chain.mjs';
import { buildResultBundle } from './result-bundle.mjs';
import { buildReleaseManifest, verifyReleaseManifest } from './release.mjs';

async function json(path) { return JSON.parse(await readFile(path, 'utf8')); }
async function atomicJson(path, value) {
  const tmp = `${path}.tmp-${process.pid}`;
  await writeFile(tmp, JSON.stringify(value, null, 2) + '\n', {mode:0o600});
  await rename(tmp,path);
}

const [cmd, a, b, c] = process.argv.slice(2);
try {
  if (cmd === 'validate') {
    validateLedger(await json(a)); console.log('VALID');
  } else if (cmd === 'validate-drill') {
    const ledger=await json(a); validateLedger(ledger); validateDrill(await json(b),ledger); console.log('VALID');
  } else if (cmd === 'export-public') {
    const ledger = await json(a); validateLedger(ledger); const out = publicLedger(ledger);
    await atomicJson(b, out); console.log(resolve(b));
  } else if (cmd === 'evaluate') {
    const ledger = await json(a); validateLedger(ledger); const result = await verifyAndEvaluateDrill(ledger, await json(b), c ?? '.');
    console.log(JSON.stringify(result, null, 2));
    if (!result.admissible) process.exitCode=3;
  } else if (cmd === 'bundle-result') {
    const ledger=await json(a); validateLedger(ledger); const drill=await json(b); const out=await buildResultBundle(ledger,drill,process.argv[6] ?? '.');
    await atomicJson(c,out); console.log(resolve(c));
    if (!out.result.admissible) process.exitCode=3;
  } else if (cmd === 'verify-chain') {
    const lines = (await readFile(a,'utf8')).trim().split(/\n+/).filter(Boolean).map(JSON.parse);
    const result = verifyChain(lines); if (!result.ok) process.exitCode = 2; console.log(JSON.stringify(result));
  } else if (cmd === 'manifest') {
    const out=await buildReleaseManifest('.'); await atomicJson(a,out); console.log(resolve(a));
  } else if (cmd === 'verify-manifest') {
    const result=await verifyReleaseManifest(await json(a), b ?? '.'); console.log(JSON.stringify(result)); if(!result.ok) process.exitCode=2;
  } else {
    console.error('usage: validate <ledger> | validate-drill <ledger> <drill> | export-public <ledger> <out> | evaluate <ledger> <drill> [evidence-root] | bundle-result <ledger> <drill> <out> [evidence-root] | verify-chain <jsonl> | manifest <out> | verify-manifest <manifest> [root]'); process.exitCode=2;
  }
} catch (e) { console.error(e.message); process.exitCode=1; }
