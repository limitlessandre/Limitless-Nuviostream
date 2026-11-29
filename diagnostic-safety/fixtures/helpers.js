// Fixture I/O copied from the preserved WCO regression harness; no runtime provider code.
function response(body,status=200,url='https://test.invalid',headers={}) {
 const b=Buffer.isBuffer(body)?body:Buffer.from(typeof body==='object'?JSON.stringify(body):String(body));
 return {ok:status>=200&&status<300,status,url,headers:{get:n=>headers[n.toLowerCase()]||''},text:async()=>b.toString('utf8'),json:async()=>JSON.parse(b.toString()),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
}
function mp4(height=720){const b=Buffer.alloc(120);b.writeUInt32BE(24,0);b.write('ftyp',4);b.write('isom',8);b.writeUInt32BE(96,24);b.write('tkhd',28);b.writeUInt32BE(1280*65536,112);b.writeUInt32BE(height*65536,116);return b;}
const amphibia=require('./amphibia-tmdb-season1.json');
const show={id:85349,name:'Amphibia',original_name:'Amphibia',original_language:'en',genres:[{id:16}],alternative_titles:{results:[]}};
function mockNetwork(options={}) {
 const calls=[];
 const packages=options.packages||[[1,'Anne or Beast? / Best Fronds'],[2,'Cane Crazy / Flood, Sweat and Tears'],[3,'Hop Luck / Stakeout'],[19,'Children of the Spore / Anne of the Year'],[20,'Reunion']];
 const series=options.series||'amphibia',tv=options.show||show,season=options.seasonData||amphibia;
 const html=packages.map(([n,t])=>`<a href="https://www.wcostream.tv/${series}-season-1-episode-${n}">${tv.name} Season 1 Episode ${n} ${t}</a>`).join('\n');
 async function fetch(url,opts={}) {
  url=String(url);calls.push({url,opts});
  if(options.override){const result=await options.override(url,opts,calls);if(result)return result;}
  if(url.includes('raw.githubusercontent.com'))throw Error('Network source dependency!');
  if(url.includes('api.themoviedb.org')) {
   if(url.includes('/season/'))return response(season,options.metadataFail?503:200,url);
   return response(tv,options.metadataFail?503:200,url);
  }
  if(url.includes('/search'))return response(`<a href="https://www.wcostream.tv/anime/${series}">${tv.name}</a>`,options.search503?503:200,url);
  if(url.includes('/anime/'))return response('<h1>'+tv.name+'</h1>'+html,200,url);
  if(url.includes('-episode-')) {
   const n=+(url.match(/-episode-(\d+)/)||[])[1],p=packages.find(x=>x[0]===n);
   return response(`<h1>${tv.name} Season 1 Episode ${n} ${p?p[1]:'Wrong title'}</h1><iframe src="https://embed.wcostream.com/inc/embed/index.php?file=episode${n}.flv&embed=cartoon"></iframe>`,200,url);
  }
  if(url.includes('getvidlink.php'))return response({server:'https://cdn.test',hd:'episode'+(url.match(/episode(\d+)/)||[])[1]},200,url);
  if(url.includes('embed.wcostream.com'))return response(`$.getJSON('/inc/embed/getvidlink.php?file=${(url.match(/episode\d+/)||['episode1'])[0]}')`,200,url);
  if(url.includes('cdn.test')&&url.includes('&json'))return response({url:'https://cdn.test/'+(url.match(/episode\d+/)||['episode1'])[0]+'.mp4'},200,url);
  if(url.includes('cdn.test'))return response(options.expired?'Expired':mp4(),options.expired?403:206,url,{'content-type':options.expired?'text/html':'video/mp4'});
  return response('',404,url);
 }
 return {fetch,calls};
}
module.exports={response,mp4,amphibia,show,mockNetwork};
