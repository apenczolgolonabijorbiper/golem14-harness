// Bounded exact-byte JSON reader for CEP artifacts. No source normalization.
import {createHash} from 'node:crypto';

export const cepHash = bytes => createHash('sha256').update(bytes).digest('hex');
export function cepRequire(condition, code, detail=code) {
  if (!condition) throw Object.assign(new Error(detail), {code});
}
export function cepUtf8(input, maxBytes=1048576) {
  cepRequire(typeof input==='string'||Buffer.isBuffer(input), 'invalid_shape', 'Expected UTF-8 bytes');
  cepRequire(Buffer.byteLength(input)<=maxBytes, 'budget_exceeded', 'Artifact byte cap');
  let text;
  try { text=typeof input==='string'?input:new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(input); }
  catch { cepRequire(false,'invalid_shape','Malformed UTF-8'); }
  cepRequire(text.isWellFormed()&&!text.startsWith('\ufeff'),'invalid_shape','Malformed Unicode or BOM');
  return text;
}
export function parseCepJson(input, maxBytes=1048576) {
  const text=cepUtf8(input,maxBytes); let i=0;
  const bad=()=>cepRequire(false,'invalid_shape','Invalid or duplicate-key JSON');
  const ws=()=>{while(/[\x20\t\r\n]/.test(text[i]??'!'))i++;};
  function string() {
    const start=i++;
    while(i<text.length) {
      const ch=text[i++];
      if(ch==='\\'){i++;continue;}
      if(ch==='"') {
        let value; try{value=JSON.parse(text.slice(start,i));}catch{bad();}
        if(!value.isWellFormed())bad(); return value;
      }
    }
    bad();
  }
  function value(depth=0) {
    if(depth>64)bad(); ws(); const ch=text[i];
    if(ch==='"')return string();
    if(ch==='{'||ch==='[') {
      const object=ch==='{', end=object?'}':']', result=object?{}:[], keys=new Set(); i++;ws();
      if(text[i]===end){i++;return result;}
      while(i<text.length) {
        if(object){
          if(text[i]!=='"')bad();const key=string();if(keys.has(key))bad();keys.add(key);ws();if(text[i++]!==':')bad();
          Object.defineProperty(result,key,{value:value(depth+1),enumerable:true,writable:true,configurable:true});
        }else result.push(value(depth+1));
        ws(); if(text[i]===end){i++;return result;}if(text[i++]!==',')bad();ws();
      }
      bad();
    }
    const token=text.slice(i).match(/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/)?.[0];
    if(!token)bad();i+=token.length;const parsed=JSON.parse(token);
    if(typeof parsed==='number'&&(!Number.isFinite(parsed)||Math.abs(parsed)>Number.MAX_SAFE_INTEGER))bad();return parsed;
  }
  const result=value();ws();if(i!==text.length)bad();return result;
}
