const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const provider = require(path.join(root, 'custom/providers/anikoto-resurrection-nexus-v1.js'));

async function run(season, { rows = [], episodes = [], mal = {} } = {}) {
  const real = global.fetch, watched = [];
  const json = body => new Response(JSON.stringify(body));
  global.fetch = async (input, options) => {
    const url = String(input);
    const local = url.match(/refs\/heads\/Limitless-nexus\/([^?]+)/);
    if (local) return new Response(fs.readFileSync(path.join(root, local[1])));
    if (url.includes('jikan')) return new Response('', { status: 503 });
    if (url.includes('anilist')) return json({ data: { Page: { media: options.body.includes('perPage:12') ? []
      : [{ id: 1, idMal: 1, seasonYear: 2020, format: 'TV', title: { romaji: 'JUJUTSU KAISEN' }, synonyms: ['JJK'] }] } } });
    if (url.includes('/season/')) return json({ air_date: '2023-07-06', episodes });
    if (url.includes('/search/tv')) return json({ results: [] });
    if (url.includes('themoviedb')) return json({ name: 'Jujutsu Kaisen', original_name: '呪術廻戦', original_language: 'ja', genres: [{ id: 16 }],
      origin_country: ['JP'], first_air_date: '2020-10-03', alternative_titles: { results: [{ title: 'Jujutsu Kaisen: Shimetsu Kaiyuu - Zenpen' }] } });
    if (url.includes('/filter')) return new Response(rows.map(([slug, name]) => `<a class="name" href="/watch/${slug}/ep-1" data-jp="${name}">${name}</a>`).join(''));
    if (url.includes('/watch/')) { const slug = url.split('/watch/')[1]; watched.push(slug); return new Response(`<div id="watch-main" data-id="${slug.split('/')[0]}"></div>`); }
    if (url.includes('/episode/list/')) { const id = url.split('/episode/list/')[1].split('?')[0]; return json({ result: `<a data-num="1" data-ids="x" data-mal="${mal[id] ?? 1}">` }); }
    return json({});
  };
  try { return { rows: await provider.getStreams('95479', 'tv', season, 1), watched }; }
  finally { global.fetch = real; }
}

const arc = ['culling-game', 'Jujutsu Kaisen: Shimetsu Kaiyuu - Zenpen'];

test('a later arc listed first cannot claim season 1', async () => {
  const r = await run(1, { rows: [arc, ['jjk-tv', 'Jujutsu Kaisen (TV)']] });
  assert.deepEqual(r.watched, ['jjk-tv/ep-1']);
  assert.doesNotMatch(r.rows[0].name, /IDENTITY CONFLICT/);
});

test('a later arc alone is not accepted as season 1', async () => {
  const r = await run(1, { rows: [arc] });
  assert.deepEqual(r.watched, []);
  assert.match(r.rows[0].name, /SEARCH NO MATCH/);
});

test('an unverified later season never falls back to the first season', async () => {
  const r = await run(2, { rows: [['jjk-tv', 'Jujutsu Kaisen (TV)']] });
  assert.deepEqual(r.watched, []);
  assert.match(r.rows[0].name, /NO SEASON MATCH/);
});

const twins = [['jjk-old', 'Jujutsu Kaisen'], ['jjk-new', 'Jujutsu Kaisen (2020)']];

test('same-titled entries are separated by the episode MAL id', async () => {
  const r = await run(1, { rows: twins, mal: { 'jjk-old': 99, 'jjk-new': 1 } });
  assert.match(r.rows[0].name, /SERVER LIST/);
});

test('a sole exact title with a different MAL id is refused', async () => {
  const r = await run(1, { rows: [twins[0]], mal: { 'jjk-old': 99 } });
  assert.match(r.rows[0].name, /IDENTITY CONFLICT/);
});

test('a later season numbered continuously by TMDB is refused', async () => {
  const r = await run(2, { rows: [['jjk-s2', 'Jujutsu Kaisen Season 2']], episodes: [{ episode_number: 26, air_date: '2023-07-06' }] });
  assert.deepEqual(r.watched, []);
  assert.match(r.rows[0].name, /NO SEASON MATCH/);
});
