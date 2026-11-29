"use strict";
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const dir=__dirname, hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const sources=JSON.parse(fs.readFileSync(path.join(dir,'provenance.json')));
const helper=fs.readFileSync(path.join(dir,'transport.js'),'utf8');
for(const [name,lock] of Object.entries(sources)) {
 const base=fs.readFileSync(path.join(dir,'baselines',name),'utf8');
 if(hash(base)!==lock.sha256)throw Error('Baseline changed: '+name);
 let code;
 if(name.startsWith('kisskh')) {
  code=fs.readFileSync(path.join(dir,'kisskh.js'),'utf8');
  code=code.replace('/* EMBED_DIAGNOSTIC_SAFETY */',helper);
 } else {
  // Preserve the exact audited self-contained WCO extraction bytes. Only the
  // exported result boundary changes; no frozen inner resolver is rewritten.
  code=base+'\n;(() => {\nconst base = typeof module !== "undefined" && module.exports ? module.exports : {getStreams:globalThis.getStreams,onSettings:globalThis.onSettings};\n'+
   'const safety = (() => { const module={exports:{}};\n'+helper+'\nreturn module.exports;})();\n'+
   'const safe=safety.wrapProvider(base,"WCO",e=>{if(typeof console!=="undefined"&&console.warn)console.warn(e.name+" • "+e.detail);});\n'+
   'if(typeof module!=="undefined"&&module.exports)module.exports=safe;else {globalThis.getStreams=safe.getStreams;globalThis.onSettings=safe.onSettings;}\n})();\n';
 }
 const target=path.join(dir,'candidates',name);
 if(process.argv.includes('--check')){if(fs.readFileSync(target,'utf8')!==code)throw Error('Candidate stale: '+name);}
 else fs.writeFileSync(target,code);
 console.log(name+' '+hash(code));
}
