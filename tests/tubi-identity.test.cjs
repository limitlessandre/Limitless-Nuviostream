const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, '..', 'custom/providers');
const entry = fs.readFileSync(path.join(dir, 'tubi-production-v4.js'), 'utf8');

const PLAYLIST = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1,RESOLUTION=1280x720\nv.m3u8\n';
const ep = (id, s, e, name) => ({ id, episode_number: String(e), title: `S0${s}:E0${e} - ${name}` });
const media = id => [{ type: 'hlsv3', resolution: 'VIDEO_RESOLUTION_720P', codec: 'VIDEO_CODEC_H264', manifest: { url: `https://cdn.invalid/${id}/a.m3u8` } }];

// Runs the real four-layer Tubi chain (from the working tree) on a synthetic Tubi and TMDB.
async function run(world, season, episode, type = 'tv', inputId = '123') {
  const logs = [], seen = [];
  const json = d => new Response(JSON.stringify(d));
  const fetch = async url => {
    url = String(url);
    const local = url.match(/\/custom\/providers\/([\w.-]+\.js)$/);
    if (local) return new Response(fs.readFileSync(path.join(dir, local[1]), 'utf8'));
    if (url.includes('themoviedb')) {
      if (url.includes('/season/')) return world.seasonDown ? new Response('', { status: 503 }) : json({ episodes: world.tmdbEpisodes.map((name, i) => ({ episode_number: i + 1, name })) });
      return json(type === 'tv'
        ? { id: Number(inputId), name: world.title, first_air_date: `${world.year}-01-01`, original_language: 'en', ...world.tmdb, alternative_titles: { results: (world.aliases || []).map(title => ({ iso_3166_1: 'US', title })) } }
        : { title: world.title, release_date: `${world.year}-01-01`, original_language: 'en', alternative_titles: { titles: [] } });
    }
    if (url.includes('signing_key')) return json({ id: 'k', key: 'a2V5' });
    if (url.includes('/device/anonymous/token')) return json({ access_token: 't' });
    if (url.includes('/api/v3/search')) return world.searchDown ? new Response('', { status: 503 }) : json(world.series.map(s => ({ id: s.id, title: s.title, year: s.year, type: s.type || 's' })));
    if (url.includes('/api/v3/series/')) return json({ episodes_by_season: [] });
    if (url.includes('/api/v3/content?')) {
      const id = new URL(url).searchParams.get('content_id');
      const series = world.series.find(s => s.id === id);
      if (series && series.episodes) return json({ children: [{ id: String(series.season), title: `Season ${series.season}`, children: series.episodes }] });
      seen.push(id);
      return json({ id, video_resources: media(id) });
    }
    if (url.includes('cdn.invalid')) return new Response(PLAYLIST);
    return new Response('', { status: 404 });
  };
  const module = { exports: {} };
  const realFetch = global.fetch;
  global.fetch = fetch;
  try {
    new Function('module', 'fetch', 'console', entry)(module, fetch, { log: m => logs.push(String(m)) });
    const rows = await module.exports.getStreams(inputId, type, season, episode);
    return { rows, log: logs.join('\n'), served: seen };
  } finally { global.fetch = realFetch; }
}

const show = (title, year, tmdbEpisodes, series) => ({ title, year, tmdbEpisodes, series });
const card = (id, title, year, season, episodes) => ({ id, title, year, season, episodes });

const wrong = [
  ['Amphibia', 2019, 'Anne or Beast?', 'AMP', 2026, 'Golden Bachelor'],
  ['Adventure Time', 2010, 'Trouble in Lumpy Space', 'Outdoor Adventure Time With Cowboy Jack', 2023, 'Beach Safety'],
  ['Hey Arnold!', 1996, "Eugene's Bike", 'Arn', 2010, 'Arn and Cecilia'],
  ['The Simpsons', 1989, 'Bart the Genius', 'Icons Unearthed: The Simpsons', 2022, 'The Pilot'],
];
for (const [title, year, wanted, other, otherYear, otherEpisode] of wrong) {
  test(`${title} never serves ${other}`, async () => {
    const r = await run(show(title, year, ['First', wanted], [card('9', other, otherYear, 1, [ep('91', 1, 1, 'x'), ep('92', 1, 2, otherEpisode)])]), 1, 2);
    assert.deepEqual(r.rows, []);
    assert.deepEqual(r.served, []);
    assert.match(r.log, /DIAG NO SERIES MATCH/);
  });
}

const eds = ['The Ed-Touchables', 'Nagged to Ed'];
const edsCard = episodes => card('1', 'Ed, Edd n Eddy', 2008, 1, episodes);

test('exact series and episode play, despite a catalogue year that differs', async () => {
  const r = await run(show('Ed, Edd n Eddy', 1999, eds, [edsCard([ep('11', 1, 1, eds[0]), ep('12', 1, 2, eds[1])])]), 1, 2);
  assert.deepEqual(r.served, ['12']);
  assert.equal(r.rows.length, 1);
  assert.match(r.rows[0].name, /^Tubi • HD 720p • \[DUB\]$/);
  assert.equal(r.rows[0].headers.Referer, 'https://tubitv.com/');
});

test('a different episode order is followed by title, not number', async () => {
  const r = await run(show('Ed, Edd n Eddy', 1999, eds, [edsCard([ep('11', 1, 1, eds[1]), ep('12', 1, 2, eds[0])])]), 1, 2);
  assert.deepEqual(r.served, ['11']);
});

test('a number match with another title is refused', async () => {
  const r = await run(show('Ed, Edd n Eddy', 1999, eds, [edsCard([ep('12', 1, 2, 'Something Else Entirely')])]), 1, 2);
  assert.deepEqual(r.rows, []);
  assert.match(r.log, /IDENTITY CONFLICT/);
});

test('no positional fallback and no other season', async () => {
  const missing = await run(show('Ed, Edd n Eddy', 1999, eds, [edsCard([ep('15', 1, 5, 'Other'), ep('16', 1, 6, 'Another')])]), 1, 2);
  assert.deepEqual(missing.served, []);
  assert.match(missing.log, /NO EPISODE MATCH/);
  const otherSeason = await run(show('Ed, Edd n Eddy', 1999, eds, [edsCard([ep('12', 1, 2, eds[1])])]), 2, 2);
  assert.deepEqual(otherSeason.served, []);
});

test('combined, part-numbered and punctuated titles still match', async () => {
  for (const [tmdb, catalogue] of [['Pizza Day / Sleepover', 'Pizza Day; Sleepover'], ['Eugene\'s Bike', 'Downtown as Fruits / Eugenes Bike'],
    ['A Zeo Beginning (1)', 'A Zeo Beginning (Pt. 1)'], ['The Mutiny, Part II', 'Mutiny (Part 2)'], ['Putty on the Brain', 'Putty on the Brian'], ['And Then There Were 10', 'And Then There Were Ten']]) {
    const r = await run(show('Ed, Edd n Eddy', 1999, ['x', tmdb], [edsCard([ep('12', 1, 2, catalogue)])]), 1, 2);
    assert.deepEqual(r.served, ['12'], `${tmdb} vs ${catalogue}`);
  }
  for (const [tmdb, catalogue] of [['A Zeo Beginning (1)', 'A Zeo Beginning (Pt. 2)'], ['Pizza Day / Sleepover', 'Pizza Day']]) {
    const r = await run(show('Ed, Edd n Eddy', 1999, ['x', tmdb], [edsCard([ep('12', 1, 2, catalogue)])]), 1, 2);
    assert.deepEqual(r.served, [], `${tmdb} vs ${catalogue}`);
  }
});

test('a generic episode title stands on coordinates only with a compatible series year', async () => {
  const episodes = [ep('12', 1, 2, 'Episode 2')];
  const ok = await run(show('Some Show', 2000, ['x', 'Real Name'], [card('1', 'Some Show', 2000, 1, episodes)]), 1, 2);
  assert.deepEqual(ok.served, ['12']);
  const remake = await run(show('Some Show', 2000, ['x', 'Real Name'], [card('1', 'Some Show', 2019, 1, episodes)]), 1, 2);
  assert.deepEqual(remake.served, []);
});

test('a longer catalogue title is accepted only with episode-title proof', async () => {
  const world = show('Unsolved Mysteries', 1987, ['x', 'The Missing Heir'], [
    card('1', 'Unsolved Mysteries With Dennis Farina', 2008, 1, [ep('12', 1, 2, 'A Different Case')]),
    card('2', 'Unsolved Mysteries With Robert Stack', 2023, 1, [ep('22', 1, 2, 'The Missing Heir')])]);
  assert.deepEqual((await run(world, 1, 2)).served, ['22']);
});

test('a TMDB alternative title identifies the series', async () => {
  const world = { ...show('Long Official Name', 2000, ['x', 'Real Name'], [card('1', 'Short Name', 2000, 1, [ep('12', 1, 2, 'Real Name')])]), aliases: ['Short Name'] };
  assert.deepEqual((await run(world, 1, 2)).served, ['12']);
});

test('movies need the exact title and a compatible year', async () => {
  const movie = (title, year) => ({ title: 'The Movie', year: 2001, series: [{ id: '5', title, year, type: 'v' }] });
  assert.deepEqual((await run(movie('The Movie', 2001), 0, 0, 'movie')).served, ['5']);
  assert.deepEqual((await run(movie('The Movie Returns', 2001), 0, 0, 'movie')).served, []);
  assert.deepEqual((await run(movie('The Movie', 2019), 0, 0, 'movie')).served, []);
});

test('missing metadata and a failed search fail closed with their own codes', async () => {
  const world = show('Ed, Edd n Eddy', 1999, eds, [edsCard([ep('12', 1, 2, eds[1])])]);
  const meta = await run({ ...world, seasonDown: true }, 1, 2);
  assert.deepEqual(meta.rows, []);
  assert.match(meta.log, /METADATA FAILED/);
  const search = await run({ ...world, searchDown: true }, 1, 2);
  assert.deepEqual(search.rows, []);
  assert.match(search.log, /NETWORK FAILED/);
});

test('Power Rangers seasons resolve to their own franchise card', async () => {
  const names = ['x', 'Shooting Star'];
  const world = show('Power Rangers', 1993, names, [card('z', 'Power Rangers Zeo', 1996, 4, [ep('z2', 4, 2, names[1])]),
    card('m', 'Mighty Morphin Power Rangers', 1993, 4, [ep('m2', 4, 2, 'Other')])]);
  // TMDB id 2328 is what switches the franchise mapping on.
  const r = await run(world, 4, 2, 'tv', '2328');
  assert.deepEqual(r.served, ['z2']);
});

// Spider-Man (1994) has a Japanese production country, so the shared layer calls it anime.
test('a Western cartoon animated in Japan never takes the loose anime route', async () => {
  const world = { ...show('Spider-Man', 1994, ['Night of the Lizard'], [card('7', 'Super Adam', 2024, 1, [ep('71', 1, 1, 'The Bully')])]),
    tmdb: { original_language: 'en', genres: [{ id: 16 }], origin_country: ['US'], production_countries: [{ iso_3166_1: 'JP' }] },
    aliases: ['H\u00f6r\u00fcm\u00e7\u0259k-Adam'] };
  const r = await run(world, 1, 1);
  assert.deepEqual(r.served, []);
  assert.match(r.log, /NO SERIES MATCH/);
});
