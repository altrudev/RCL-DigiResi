import { mkdir, readFile, writeFile, lstat } from 'node:fs/promises';
import { dirname, isAbsolute, join, normalize, resolve, sep, relative } from 'node:path';
import { sha256Object, sha256Text } from './hash.mjs';
import { resolveEvidencePath, DEFAULT_MAX_EVIDENCE_BYTES } from './evidence.mjs';

function req(c,m){if(!c)throw new Error(m);}
function contained(root,target){const r=relative(root,target); return r===''||(!r.startsWith('..'+sep)&&r!=='..'&&!isAbsolute(r));}
const rank={public:0,community:1,protected:2};

export async function exportEvidenceBundle(refs,evidenceRoot='.',options={}){
  req(Array.isArray(refs)&&refs.length>0,'evidence refs required');
  const items=[]; let disclosure='public';
  for(const ref of refs){
    const target=await resolveEvidencePath(ref,evidenceRoot,options);
    const bytes=await readFile(target.path);
    req(bytes.length<= (options.maxBytes??DEFAULT_MAX_EVIDENCE_BYTES),'evidence exceeds bundle size bound');
    const actual=sha256Text(bytes); req(actual===ref.sha256,`evidence hash mismatch: ${ref.id}`);
    if(rank[ref.disclosure??'protected']>rank[disclosure])disclosure=ref.disclosure??'protected';
    items.push({id:ref.id,path:ref.path,sha256:ref.sha256,bytes:bytes.length,disclosure:ref.disclosure??'protected',contentBase64:bytes.toString('base64')});
  }
  const base={schemaVersion:'rcl-evidence-bundle-0.3',disclosure,items};
  return {...base,bundleDigest:sha256Object(base)};
}

export function verifyEvidenceBundle(bundle,options={}){
  req(bundle?.schemaVersion==='rcl-evidence-bundle-0.3','evidence bundle version invalid');
  req(Array.isArray(bundle.items)&&bundle.items.length>0,'evidence bundle items required');
  const base={schemaVersion:bundle.schemaVersion,disclosure:bundle.disclosure,items:bundle.items}; req(bundle.bundleDigest===sha256Object(base),'evidence bundle digest mismatch');
  const maxBytes=options.maxBytes??DEFAULT_MAX_EVIDENCE_BYTES;
  for(const item of bundle.items){
    req(typeof item.path==='string'&&item.path.length>0,'bundle item path required'); const n=normalize(item.path); req(!isAbsolute(item.path)&&n!=='..'&&!n.startsWith('..'+sep),'bundle item path escapes root');
    const bytes=Buffer.from(item.contentBase64??'','base64'); req(bytes.length===item.bytes,'bundle item byte count mismatch'); req(bytes.length<=maxBytes,'bundle item exceeds size bound'); req(sha256Text(bytes)===item.sha256,'bundle item hash mismatch');
  }
  return true;
}

export async function importEvidenceBundle(bundle,destRoot,options={}){
  verifyEvidenceBundle(bundle,options); const root=resolve(destRoot); await mkdir(root,{recursive:true,mode:0o700}); const written=[];
  for(const item of bundle.items){
    const target=resolve(root,normalize(item.path)); req(contained(root,target),'bundle item path escapes destination');
    await mkdir(dirname(target),{recursive:true,mode:0o700});
    try{await lstat(target); throw new Error(`destination exists: ${item.path}`);}catch(e){if(e.code!=='ENOENT')throw e;}
    const bytes=Buffer.from(item.contentBase64,'base64'); await writeFile(target,bytes,{mode:0o600,flag:'wx'}); written.push({id:item.id,path:item.path,sha256:item.sha256,bytes:item.bytes});
  }
  return {ok:true,written};
}
