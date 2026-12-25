const test = require('node:test'), assert = require('node:assert/strict');
const path = require('node:path');
const { resolveAnimeIdentity } = require(path.join(__dirname, '..', 'custom', 'providers', 'anime-identity.js'));

const json = body => new Response(JSON.stringify(body), { status: 200 });
const show = anime => ({ name: 'Naruto', original_name: 'ナルト', first_air_date: '2002-10-03', original_language: anime ? 'ja' : 'en',
  genres: [{ id: anime ? 16 : 18 }], origin_country: [anime ? 'JP' : 'US'], external_ids: { imdb_id: 'tt0409591' }, alternative_titles: { results: [] } });

async function run(jikan, anime = true, media) {
  const real = global.fetch, calls = [];
  global.fetch = (url, options) => {
    const u = String(url); calls.push(u);
    if (u.includes('api.jikan.moe')) return jikan(options);
    if (u.includes('graphql.anilist.co')) return Promise.resolve(json({ data: { Page: { media: media || [{ id: 20, idMal: 20, seasonYear: 2002, format: 'TV', title: { english: 'Naruto', romaji: 'NARUTO' }, synonyms: ['NARUTO -ナルト-'] }] } } }));
    if (u.includes('api.themoviedb.org/3/search')) return Promise.resolve(json({ results: [] }));
    if (u.includes('api.themoviedb.org')) return Promise.resolve(json(show(anime)));
    return Promise.resolve(json({ results: [] }));
  };
  const started = Date.now();
  try { return { identity: await resolveAnimeIdentity('46260', 'tv', 1, 1), calls, ms: Date.now() - started }; }
  finally { global.fetch = real; }
}

test('an AniList match never waits on Jikan', async () => {
  const r = await run(() => new Promise(() => {}));
  assert.equal(r.calls.some(u => u.includes('jikan')), false);
  assert.equal(r.identity.anilistId, 20);
  assert.equal(r.identity.malId, 20);
});

test('when AniList finds nothing, a stalled Jikan costs one bounded attempt', async () => {
  const r = await run(() => new Promise(() => {}), true, [{ id: 9, title: { romaji: 'Unrelated' } }]);
  assert.equal(r.calls.filter(u => u.includes('jikan')).length, 1);
  assert.equal(r.identity.anilistId, null);
  assert.ok(r.ms < 4000, `took ${r.ms}ms`);
});

test('non-anime never calls anime databases', async () => {
  const r = await run(() => Promise.reject(new Error('unexpected')), false);
  assert.equal(r.identity.isAnime, false);
  assert.equal(r.calls.some(u => /jikan|anilist|reanime/.test(u)), false);
});

const down = () => Promise.resolve(new Response('', { status: 503 }));
const entry = (id, year) => ({ id, idMal: id, seasonYear: year, format: 'TV', title: { romaji: 'Naruto' }, synonyms: ['NARUTO'] });

test('an older same-named series listed first does not win', async () => {
  const r = await run(down, true, [entry(1, 1980), entry(20, 2002)]);
  assert.equal(r.identity.anilistId, 20);
});

test('only a wrong-year series means no anime id rather than the wrong one', async () => {
  const r = await run(down, true, [entry(1, 1980)]);
  assert.equal(r.identity.anilistId, null);
});
