"use strict";
// Read-only Node HTTP extraction/media evidence. NOT native app playback.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const media={mp4Height(bytes){const i=bytes.indexOf('tkhd');if(i<4)return 0;const size=bytes.readUInt32BE(i-4),end=i-4+size;return end<=bytes.length&&size>=16?bytes.readUInt32BE(end-4)/65536:0;}};
const source=fs.readFileSync(path.join(__dirname,'candidates/wco-unified-production-v1.js'),'utf8');
async function run(label,id,season,episode) {
 const evidence=[],statuses=[],start=Date.now();
 const fetchBounded=async(url,options={})=>{
  const r=await fetch(url,{...options,signal:AbortSignal.any([AbortSignal.timeout(12000),...(options.signal?[options.signal]:[])])});
  statuses.push({stage:new URL(url).hostname==='api.themoviedb.org'?'metadata':'source/player/media',status:r.status});return r;
 };
 const c=vm.createContext({module:{exports:{}},fetch:fetchBounded,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,console:{warn:x=>evidence.push(String(x)),log:()=>{},error:()=>{}}});
 vm.runInContext(source,c);
 let rows=[];try{rows=await c.module.exports.getStreams(id,'tv',season,episode);}catch(_){evidence.push('Unexpected outer failure; raw exception suppressed');}
 const checks=[];
 for(const row of rows) {
  try{
   const r=await fetchBounded(row.url,{headers:{...row.headers,Range:'bytes=0-65535'}});
   const reader=r.body.getReader(),chunks=[];let length=0;
   while(length<65536){const {value,done}=await reader.read();if(done)break;chunks.push(Buffer.from(value).subarray(0,65536-length));length+=chunks.at(-1).length;}
   await reader.cancel();const bytes=Buffer.concat(chunks);
   checks.push({name:row.name,quality:row.quality,status:r.status,bytes:bytes.length,measuredHeight:media.mp4Height(bytes),headerNames:Object.keys(row.headers||{})});
  }catch(_){checks.push({name:row.name,quality:row.quality,probeFailed:true});}
 }
 return {label,elapsedMs:Date.now()-start,streamCount:rows.length,checks,evidence,statuses,nativePlaybackValidated:false};
}
(async()=>{
 const cases=await Promise.all([run('Guardian Fitz',94664,0,2),run('Amphibia combined',85349,1,2),run('AOT ordinary',1429,1,1),run('AOT S0E7',1429,0,7)]);
 const report={checkedAt:new Date().toISOString(),kind:'Node live HTTP only',cases};
 fs.writeFileSync(path.join(__dirname,'reports/live-http.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(cases.map(({statuses,checks,...c})=>({...c,checks:checks.map(x=>({quality:x.quality,status:x.status,measuredHeight:x.measuredHeight})),statuses:[...new Set(statuses.map(x=>x.status))]})),null,2));
})().catch(()=>{console.error('Live HTTP check failed; raw error suppressed');process.exitCode=1;});
