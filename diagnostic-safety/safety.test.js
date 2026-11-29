"use strict";
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const safety=require('./transport'),h=require('./fixtures/helpers');
const dir=__dirname,read=p=>fs.readFileSync(path.join(dir,p),'utf8');
function load(code,fetch,logs=[]) {
 const context=vm.createContext({module:{exports:{}},fetch,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,console:{log:()=>{},warn:x=>logs.push(x),error:()=>{}}});
 vm.runInContext(code,context);return context.module.exports;
}
const json=x=>JSON.parse(JSON.stringify(x));
const genuine={name:'KissKH • HD 720p • [HSUB]',url:'https://media.invalid/episode.m3u8',quality:'720p',language:'Japanese',type:'m3u8',headers:{Referer:'https://player.invalid/'},subtitles:[{url:'https://subs.invalid/en.vtt',language:'English'}]};
const legacyKiss={name:'KissKH • DIAG NO SOURCE FOUND',quality:'DIAG',url:'https://kisskh.ovh/favicon.ico',type:'mp4'};
const legacyWco={name:'WCO • DIAG NO SPECIAL MATCH • S0E7',quality:'DIAG',url:'magnet:?dn=WCO%20Unified%20Diagnostic'};

for(const provider of ['KissKH','WCO']) {
 for(const type of ['movie','tv'])test(provider+' removes final diagnostic targets for '+type,()=>{
  const logs=[];const rows=safety.finalize(provider,[provider==='WCO'?legacyWco:legacyKiss],type,0,7,x=>logs.push(x));
  assert.deepEqual(rows,[]);assert.equal(logs.length,1);assert.equal(logs[0].visibleDiagnostic,false);
  assert.ok(!('url' in logs[0]));assert.ok(!JSON.stringify(logs).match(/https:|magnet:|infoHash|cookie/i));
 });
 test(provider+' preserves exact genuine rows when optional diagnostics coexist',()=>{
  const logs=[],result=safety.finalize(provider,[legacyKiss,genuine,legacyWco],'tv',1,2,x=>logs.push(x));
  assert.deepEqual(result,[genuine]);assert.equal(result[0],genuine);assert.deepEqual(logs,[]);
 });
 test(provider+' concurrent failures have invocation-local coordinates and no secret leakage',async()=>{
  const logs=[],wrapped=safety.wrapProvider({getStreams:async()=>{throw Error('cookie=SECRET https://private.invalid/?token=abc');}},provider,x=>logs.push(x));
  await Promise.all([wrapped.getStreams('private-id','tv',0,2),wrapped.getStreams('private-id','tv',3,4)]);
  assert.deepEqual(logs.map(x=>x.position).sort(),['S0E2','S3E4']);assert.ok(!JSON.stringify(logs).match(/SECRET|private|token|cookie/));
 });
}
test('unknown upstream text and forged stage never enter internal evidence',()=>{
 const logs=[];safety.finalize('WCO',[{...legacyWco,name:'WCO • DIAG HTTP 503 token=SECRET • https://private.invalid'}],'tv','bad',0,x=>logs.push(x));
 assert.equal(logs[0].code,'EXTRACTION FAILED');assert.match(logs[0].name,/S\?E0/);assert.ok(!JSON.stringify(logs).includes('SECRET'));
});
test('logging failure cannot break a valid result or an empty result',()=>{
 const logger=()=>{throw Error('sink unavailable');};
 assert.deepEqual(safety.finalize('WCO',[],'tv',1,1,logger),[]);
 assert.deepEqual(safety.finalize('WCO',[genuine],'tv',1,1,logger),[genuine]);
});

for(const status of [403,429,503])test('KissKH module HTTP '+status+' is truthful and returns no fake media',async()=>{
 const logs=[],p=load(read('candidates/kisskh-production-v2.js'),async()=>h.response('',status),logs);
 assert.deepEqual(json(await p.getStreams(1,'tv',0,2)),[]);assert.match(logs[0],new RegExp('DIAG HTTP '+status+' • S0E2'));assert.ok(!logs[0].includes('NO SOURCE FOUND'));
});
for(const [name,fetch,code] of [
 ['network',async()=>{throw Error('token=SECRET');},'NETWORK FAILED'],
 ['malformed module',async()=>h.response('not javascript !',200),'MODULE LOAD FAILED'],
 ['empty module',async()=>h.response('',200),'MODULE LOAD FAILED'],
 ['missing export',async()=>h.response('module.exports={}',200),'MODULE LOAD FAILED'],
 ['resolver throws',async()=>h.response('module.exports={getStreams:async()=>{throw Error("token=SECRET")}}',200),'RUNTIME ERROR'],
 ['resolver empty',async()=>h.response('module.exports={getStreams:async()=>[]}',200),'EXTRACTION FAILED'],
 ['upstream diagnostic',async()=>h.response('module.exports={getStreams:async()=>'+JSON.stringify([legacyKiss])+'}',200),'EXTRACTION FAILED']
])test('KissKH '+name+' is safe without inventing absence',async()=>{
 const logs=[],p=load(read('candidates/kisskh-production-v2.js'),fetch,logs);
 assert.deepEqual(json(await p.getStreams(1,'tv',1,2)),[]);assert.match(logs[0],new RegExp('DIAG '+code));assert.ok(!logs.join('').includes('SECRET'));
});
test('KissKH successes are identical to 1.1.1 including actual naming, subtitles and headers',async()=>{
 const rows=[{...genuine,name:'Original'}, {...genuine,name:'English Dub',language:'English',audioLanguage:'en'}];
 const source='module.exports={getStreams:async()=>'+JSON.stringify(rows)+'}';
 const before=load(read('baselines/kisskh-production-v2.js'),async()=>h.response(source));
 const logs=[],after=load(read('candidates/kisskh-production-v2.js'),async()=>h.response(source),logs);
 assert.deepEqual(json(await after.getStreams(1,'tv',1,1)),json(await before.getStreams(1,'tv',1,1)));assert.deepEqual(logs,[]);
});
test('KissKH optional diagnostic cannot discard a playable row',async()=>{
 const source='module.exports={getStreams:async()=>'+JSON.stringify([genuine,legacyKiss])+'}';
 const logs=[],after=load(read('candidates/kisskh-production-v2.js'),async()=>h.response(source),logs);
 const result=json(await after.getStreams(1,'tv',1,1));assert.equal(result.length,1);assert.equal(result[0].url,genuine.url);assert.deepEqual(logs,[]);
});
test('actual frozen KissKH resolver preserves owned HLS tiers and decrypted subtitle route',async()=>{
 const resolver=read('dependencies/kisskh-resolver.js');
 assert.equal(crypto.createHash('sha256').update(resolver).digest('hex'),'58d81a060ee7fab17ad561be56129a2452127c921928ab9fe2008dbace946907');
 const fetch=async u=>{
  u=String(u);
  if(u.includes('raw.githubusercontent.com'))return h.response(resolver);
  if(u.includes('api.themoviedb.org'))return h.response({name:'Verified Example',original_name:'Verified Example',original_language:'ja',first_air_date:'2020-01-01',number_of_episodes:1});
  if(u.includes('/DramaList/Search'))return h.response([{id:123,title:'Verified Example'}]);
  if(u.includes('/DramaList/Drama/'))return h.response({title:'Verified Example',releaseDate:'2020',episodes:[{id:77,number:1}]});
  if(u.includes('/enc-kisskh'))return h.response({status:200,result:'fixture-token'});
  if(u.includes('/DramaList/Episode/'))return h.response({Video:'https://media.invalid/master.m3u8'});
  if(u.includes('/api/Sub/'))return h.response([{src:'https://subs.invalid/en.txt',label:'English'}]);
  if(u==='https://media.invalid/master.m3u8')return h.response('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1920x1080\n1080.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=1000000,RESOLUTION=1280x720\n720.m3u8');
  return h.response('',404);
 };
 const before=await load(read('baselines/kisskh-production-v2.js'),fetch).getStreams(1,'tv',1,1);
 const logs=[],after=await load(read('candidates/kisskh-production-v2.js'),fetch,logs).getStreams(1,'tv',1,1);
 assert.equal(after.length,2);assert.deepEqual(json(after),json(before));
 assert.deepEqual(json(after.map(r=>r.quality)),['1080p','720p']);
 assert.ok(after.every(r=>r.subtitles[0].url.startsWith('https://enc-dec.app/api/dec-kisskh?')));assert.deepEqual(logs,[]);
});
test('browser-style exports also suppress WCO failure without a CommonJS module',async()=>{
 const logs=[],context=vm.createContext({fetch:h.mockNetwork({metadataFail:true}).fetch,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,console:{warn:x=>logs.push(x)}});
 vm.runInContext(read('candidates/wco-unified-production-v1.js'),context);
 assert.deepEqual(json(await context.getStreams(85349,'tv',1,2)),[]);assert.match(logs[0],/TMDB LOOKUP FAILED/);
});
test('canonical internal failure evidence passes strict API-limitation checks',()=>{
 const {audit}=require('../scripts/provider-standards/check');
 for(const stage of ['EXTRACTION FAILED','MODULE LOAD FAILED','TMDB LOOKUP FAILED','NO SPECIAL MATCH','EXTRACTION TIMEOUT']) {
  const failure=safety.report('WCO',stage,'tv',0,7);
  const result=audit({policy:{provider:'WCO',diagnosticTransportUnavailable:true},items:[],failure});
  assert.equal(result.errors,0,stage);assert.ok(result.issues.some(x=>x.code==='DIAGNOSTIC_API_LIMIT'));
 }
});
test('WCO metadata failure preserves its actual stage internally and exports no diagnostic',async()=>{
 const logs=[],p=load(read('candidates/wco-unified-production-v1.js'),h.mockNetwork({metadataFail:true}).fetch,logs);
 assert.deepEqual(json(await p.getStreams(85349,'tv',1,2)),[]);assert.match(logs[0],/DIAG TMDB LOOKUP FAILED • S1E2/);
});
test('Amphibia keeps identical production streams and combined Episode 1 ownership',async()=>{
 const before=h.mockNetwork(),after=h.mockNetwork(),logs=[];
 const a=await load(read('baselines/wco-unified-production-v1.js'),before.fetch).getStreams(85349,'tv',1,2);
 const b=await load(read('candidates/wco-unified-production-v1.js'),after.fetch,logs).getStreams(85349,'tv',1,2);
 assert.ok(b.length);assert.deepEqual(json(b),json(a));assert.deepEqual(logs,[]);
 assert.ok(after.calls.some(x=>x.url.includes('amphibia-season-1-episode-1')));
});
let capturedAotFailure;
test('AOT S0E7 retains safe identity rejection and truthful internal NO SPECIAL MATCH',async()=>{
 const fixture=require('./fixtures/aot-special-metadata.json'),links=fs.readFileSync(path.join(dir,'fixtures/aot-wco-ova-links.html'),'utf8');
 const net=h.mockNetwork({show:fixture.show,seasonData:fixture.season,override:u=>u.includes('/anime/')?h.response('<h1>Attack on Titan</h1>'+links,200,u):u.includes('/search')?h.response('',200,u):null});
 const logs=[],rows=await load(read('candidates/wco-unified-production-v1.js'),net.fetch,logs).getStreams(1429,'tv',0,7);
 capturedAotFailure=json(rows);assert.deepEqual(capturedAotFailure,[]);assert.match(logs[0],/DIAG NO SPECIAL MATCH • S0E7/);assert.ok(!net.calls.some(x=>x.url.includes('embed.wcostream.com')));
});
test('Guardian Fitz candidate retains four identical verified DUB/HSUB streams',async()=>{
 const {network,checkFour}=require('./fixtures/guardian-network'),a=network(),b=network(),logs=[];
 const previous=await load(read('baselines/wco-unified-production-v1.js'),a.fetch).getStreams(94664,'tv',0,2);
 const result=await load(read('candidates/wco-unified-production-v1.js'),b.fetch,logs).getStreams(94664,'tv',0,2);
 checkFour(result);assert.deepEqual(json(result),json(previous));assert.deepEqual(logs,[]);
});
test('audited WCO extraction bytes are unchanged at the start of the repaired artifact',()=>{
 const original=read('baselines/wco-unified-production-v1.js');
 assert.equal(crypto.createHash('sha256').update(original).digest('hex'),'513d3fdf26e3060a8fe3ad98d9b45d93e63e4e6ee909b2e6507c4e34c17a11d2');
 assert.ok(read('candidates/wco-unified-production-v1.js').startsWith(original));
});
test('write actual candidate failure output for both pinned Kotlin clients',async()=>{
 const kissFailure=json(await load(read('candidates/kisskh-production-v2.js'),async()=>h.response('',503)).getStreams(1,'tv',0,2));
 const wcoFailure=json(await load(read('candidates/wco-unified-production-v1.js'),h.mockNetwork({metadataFail:true}).fetch).getStreams(85349,'tv',1,2));
 assert.ok(Array.isArray(capturedAotFailure),'Run the full suite to capture actual AOT failure output');
 const fixtures={legacyKiss:[legacyKiss],legacyWco:[legacyWco],genuine:[genuine],kissFailure,wcoFailure,aotFailure:capturedAotFailure};
 fs.writeFileSync(path.join(dir,'client-tests/rows.json'),JSON.stringify(fixtures,null,2)+'\n');
});
