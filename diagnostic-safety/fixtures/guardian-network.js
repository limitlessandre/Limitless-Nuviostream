const fs=require('node:fs'),assert=require('node:assert/strict');
const h=require('./helpers'),fixture=require('./guardian-metadata.json');
const base='https://www.wcostream.tv',series=base+'/anime/mushoku-tensei-jobless-reincarnation';
const links=fs.readFileSync(__dirname+'/guardian-wco-links.html','utf8');
const pages={Dub:fs.readFileSync(__dirname+'/guardian-dub-page.html','utf8'),Sub:fs.readFileSync(__dirname+'/guardian-sub-page.html','utf8')};
function network(options={}) {
 const calls=[],show=structuredClone(fixture.show),season=structuredClone(fixture.season);
 if(options.episode)season.episodes=season.episodes.map(e=>e.episode_number===2?{...e,episode_number:options.episode}:e);
 const list=options.list||links;
 async function fetch(url,opts={}) {
  url=String(url);calls.push({url,opts});
  if(url.includes('api.themoviedb.org'))return h.response(url.includes('/season/')?season:show,200,url);
  if(url.includes('/search'))return h.response(`<a href="${series}">${show.name}</a>`,200,url);
  if(url.includes('/anime/'))return h.response('<h1>'+show.name+'</h1>'+list,200,url);
  if(url.includes('www.wcostream.tv')&&url.includes('episode-0')){
   const variant=url.includes('subbed')?'Sub':'Dub';let page=pages[variant];
   if(options.page)page=options.page(page,variant,url);
   return h.response(page+`<iframe src="https://embed.wcostream.com/inc/embed/index.php?file=guardian-${variant}.flv&amp;embed=test"></iframe>`,200,url);
  }
  if(url.includes('getvidlink.php')){
   const variant=url.includes('Sub')?'Sub':'Dub';return h.response({server:'https://guardian.test',fullhd:variant+'1080',hd:variant+'720',enc:variant+'480'},200,url);
  }
  if(url.includes('embed.wcostream.com'))return h.response(`$.getJSON('/inc/embed/getvidlink.php?file=guardian-${url.includes('Sub')?'Sub':'Dub'}')`,200,url);
  if(url.includes('guardian.test')){
   const parsed=new URL(url),token=parsed.searchParams.get('evid')||parsed.pathname.split('/').pop().replace(/\.mp4$/,'');
   if(url.includes('&json'))return h.response({url:'https://guardian.test/'+token+'.mp4'},200,url);
   return h.response(h.mp4(token.includes('1080')?1080:token.includes('720')?720:480),206,url,{'content-type':'video/mp4'});
  }
  return h.response('',404,url);
 }
 return {fetch,calls,show,season};
}
function checkFour(rows) {
 assert.equal(rows.length,4);assert.ok(rows.every(r=>r.quality!=='DIAG'));
 assert.deepEqual(new Set(rows.map(r=>r.quality+' '+(r.name.includes('[HSUB]')?'HSUB':'DUB'))),new Set(['1080p DUB','1080p HSUB','720p DUB','720p HSUB']));
 assert.ok(rows.every(r=>r.headers.Referer.includes('guardian-')&&r.headers.Origin==='https://embed.wcostream.com'));
}

module.exports={network,checkFour};
