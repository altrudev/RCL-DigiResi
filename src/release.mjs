import { readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { sha256File } from './hash.mjs';

const DEFAULT_EXCLUDES = new Set(['.git','node_modules','RELEASE-MANIFEST.json']);

async function walk(root, dir=root, out=[]) {
  for (const ent of await readdir(dir,{withFileTypes:true})) {
    if (DEFAULT_EXCLUDES.has(ent.name)) continue;
    const path = join(dir,ent.name);
    if (ent.isDirectory()) await walk(root,path,out);
    else if (ent.isFile()) out.push(path);
  }
  return out;
}

export async function buildReleaseManifest(root='.') {
  const files = (await walk(root)).sort();
  const entries=[];
  for (const path of files) {
    const info=await stat(path);
    entries.push({path:relative(root,path).replace(/\\/g,'/'),sha256:await sha256File(path),bytes:info.size});
  }
  return {schemaVersion:'rcl-release-manifest-0.2',algorithm:'sha256',files:entries};
}

export async function verifyReleaseManifest(manifest, root='.') {
  if (manifest?.schemaVersion !== 'rcl-release-manifest-0.2' || manifest?.algorithm !== 'sha256' || !Array.isArray(manifest.files)) {
    return {ok:false,reason:'manifest format invalid'};
  }
  const findings=[];
  for (const entry of manifest.files) {
    try {
      const info=await stat(join(root,entry.path));
      const actual=await sha256File(join(root,entry.path));
      findings.push({path:entry.path,ok:info.isFile() && info.size===entry.bytes && actual===entry.sha256,expected:entry.sha256,actual,bytes:info.size});
    } catch (error) {
      findings.push({path:entry.path,ok:false,reason:error.code==='ENOENT'?'file missing':error.message});
    }
  }
  return {ok:findings.every(f=>f.ok),files:findings.length,findings};
}
