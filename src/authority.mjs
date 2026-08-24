import { verify as cryptoVerify } from 'node:crypto';
import { sha256Object } from './hash.mjs';

const ID=/^[a-z0-9][a-z0-9._:-]{1,127}$/;
function req(c,m){if(!c)throw new Error(m);}
function reqId(v,w){req(typeof v==='string'&&ID.test(v),`${w}: invalid id`);}

export function grantPayload(authorityId,grant){
  return {
    authorityId,
    capabilityId:grant.capabilityId,
    scopes:[...grant.scopes],
    validFrom:grant.validFrom??null,
    validUntil:grant.validUntil??null,
    constraints:grant.constraints??null
  };
}
export function grantDigest(authorityId,grant){return sha256Object(grantPayload(authorityId,grant));}

function parseTime(value,where){
  if(value===null||value===undefined)return null;
  const n=Date.parse(value); req(Number.isFinite(n),`${where} invalid timestamp`); return n;
}

export function validateAuthorityRegistry(registry,capabilityIds){
  req(Array.isArray(registry)&&registry.length>0,'authorityRegistry required');
  const ids=new Set();
  for(const [i,a] of registry.entries()){
    const w=`authorityRegistry[${i}]`; reqId(a.authorityId,`${w}.authorityId`); req(!ids.has(a.authorityId),`${w}: duplicate authority ${a.authorityId}`); ids.add(a.authorityId);
    req(typeof a.name==='string'&&a.name.trim(),`${w}.name required`); req(Array.isArray(a.grants)&&a.grants.length>0,`${w}.grants required`);
    for(const [j,g] of a.grants.entries()){
      const gw=`${w}.grants[${j}]`; reqId(g.capabilityId,`${gw}.capabilityId`); req(capabilityIds.has(g.capabilityId),`${gw}: unknown capability ${g.capabilityId}`);
      req(Array.isArray(g.scopes)&&g.scopes.length>0,`${gw}.scopes required`); for(const s of g.scopes)req(typeof s==='string'&&s.length>0,`${gw}: invalid scope`);
      const from=parseTime(g.validFrom,`${gw}.validFrom`), until=parseTime(g.validUntil,`${gw}.validUntil`); if(from!==null&&until!==null)req(from<=until,`${gw}: invalid validity window`);
      req(/^[a-f0-9]{64}$/.test(g.grantDigest??''),`${gw}.grantDigest required`); req(g.grantDigest===grantDigest(a.authorityId,g),`${gw}.grantDigest mismatch`);
      if(g.signature!==undefined){
        req(a.publicKeyPem&&typeof a.publicKeyPem==='string',`${gw}: signed grant requires authority publicKeyPem`);
        req(g.signature?.algorithm==='ed25519',`${gw}.signature.algorithm unsupported`);
        req(typeof g.signature.signatureBase64==='string'&&g.signature.signatureBase64.length>0,`${gw}.signature.signatureBase64 required`);
      }
    }
  }
  return true;
}

export function resolveAuthorityGrant(ledger,authorityRef,capabilityId,observedAt){
  req(authorityRef&&typeof authorityRef==='object','drill authority required'); reqId(authorityRef.authorityId,'drill.authority.authorityId');
  req(typeof authorityRef.scope==='string'&&authorityRef.scope.length>0,'drill authority scope required');
  req(/^[a-f0-9]{64}$/.test(authorityRef.grantDigest??''),'drill authority grantDigest required');
  const authority=ledger.authorityRegistry.find(a=>a.authorityId===authorityRef.authorityId); req(authority,'authority not registered');
  const grant=authority.grants.find(g=>g.capabilityId===capabilityId&&g.grantDigest===authorityRef.grantDigest); req(grant,'authority grant not found for capability');
  req(grant.scopes.includes(authorityRef.scope),'authority not permitted for capability/scope');
  const at=parseTime(observedAt,'observedAt'); req(at!==null,'observedAt required for authority validity');
  const from=parseTime(grant.validFrom,'grant.validFrom'), until=parseTime(grant.validUntil,'grant.validUntil');
  if(from!==null)req(at>=from,'authority grant not yet valid'); if(until!==null)req(at<=until,'authority grant expired');
  if(grant.signature){
    const ok=cryptoVerify(null,Buffer.from(grant.grantDigest,'hex'),authority.publicKeyPem,Buffer.from(grant.signature.signatureBase64,'base64'));
    req(ok,'authority grant signature invalid');
  }
  return {authority,grant};
}
