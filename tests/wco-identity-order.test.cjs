const test = require('node:test'), assert = require('node:assert/strict');
const path = require('node:path');
const json = body => new Response(JSON.stringify(body), { status: 200 });

test('the shipped WCO bundle gets anime aliases from AniList without waiting on Jikan', async () => {
  const real = global.fetch, calls = [];
  global.fetch = async url => {
    const u = String(url); calls.push(u);
    if (u.includes('api.jikan.moe')) return new Promise(() => {});
    if (u.includes('graphql.anilist.co')) return json({ data: { Page: { media: [{ id: 20, idMal: 20, seasonYear: 2002, format: 'TV', title: { english: 'Naruto', romaji: 'NARUTO' }, synonyms: [] }] }, Media: { id: 20, idMal: 20, title: { romaji: 'NARUTO' } } } });
    if (u.includes('/season/')) return json({ id: 1, season_number: 1, episodes: [{ id: 2, season_number: 1, episode_number: 1, name: 'Enter: Naruto Uzumaki!' }] });
    if (u.includes('api.themoviedb.org/3/search')) return json({ results: [] });
    if (u.includes('api.themoviedb.org')) return json({ id: 46260, number_of_seasons: 1, seasons: [{ season_number: 1, episode_count: 57 }], name: 'Naruto', original_name: 'ナルト', first_air_date: '2002-10-03', original_language: 'ja', genres: [{ id: 16 }], origin_country: ['JP'], external_ids: {}, alternative_titles: { results: [] } });
    return new Response('', { status: 403 });
  };
  try {
    const provider = require(path.join(__dirname, '..', 'custom/providers/wco-unified-production-v1.js'));
    await provider.getStreams('46260', 'tv', 1, 1);
  } finally { global.fetch = real; }
  assert.ok(calls.some(u => u.includes('anilist')), 'AniList was not asked');
  assert.equal(calls.some(u => u.includes('jikan')), false);
});
