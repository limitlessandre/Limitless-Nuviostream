const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'custom/providers/tubi-production-v4.js'), 'utf8');

// Runs the real presentation wrapper around stubbed extractor rows and playlists.
async function run(originalLanguage, playlists) {
  const rows = Object.keys(playlists).map(url => ({ name: 'Tubi', url, quality: '720p', language: 'English' }));
  const fetch = async url => {
    url = String(url);
    if (url.includes('tubi-production-v3')) return new Response(`module.exports={getStreams:async()=>(${JSON.stringify(rows)})}`);
    if (url.includes('themoviedb')) return originalLanguage ? new Response(JSON.stringify({ original_language: originalLanguage })) : new Response('', { status: 503 });
    return new Response(playlists[url]);
  };
  const module = { exports: {} };
  new Function('module', 'fetch', source)(module, fetch);
  return module.exports.getStreams('1', 'tv', 1, 1);
}
const audio = (...names) => '#EXTM3U\n' + names.map(n => `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="${n}"`).join('\n');
const muxed = '#EXTM3U\n';
const url = name => `https://cdn.invalid/asset/${name}.m3u8`;

test('declared Japanese audio is reported, and its muxed sibling is not called English', async () => {
  const rows = await run('en', { [url('a')]: audio('Japanese'), [url('b')]: muxed });
  assert.deepEqual(rows.map(r => r.language), ['Japanese', 'Unknown']);
  for (const row of rows) assert.match(row.name, /\[UNK\]/);
});

test('undeclared audio on a non-English work, or with no metadata, is Unknown', async () => {
  for (const language of ['ja', null]) {
    const rows = await run(language, { [url('a')]: muxed });
    assert.equal(rows[0].language, 'Unknown');
    assert.doesNotMatch(rows[0].name, /DUB/);
  }
});

test('an English-original work keeps English as the documented fallback', async () => {
  assert.equal((await run('en', { [url('a')]: muxed }))[0].language, 'English');
});

test('two declared audio tracks are DUAL', async () => {
  assert.match((await run('ja', { [url('a')]: audio('English', 'Japanese') }))[0].name, /\[DUAL\]/);
});
