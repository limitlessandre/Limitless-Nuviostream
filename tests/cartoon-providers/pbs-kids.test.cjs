const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const FILE = path.join(__dirname, "../../custom/providers/pbs-kids-nexus-v1.js");

const MASTER = (audio) => `#EXTM3U\n${audio.map((l) => `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",LANGUAGE="${l}",NAME="${l}"`).join("\n")}\n#EXT-X-STREAM-INF:BANDWIDTH=900,RESOLUTION=1280x720\nhi.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=100,RESOLUTION=480x270\nlo.m3u8\n`;
const item = (title, extra = {}) => Object.assign({ title, video_type: "Episode", air_date: "1999-01-01T00:00:00-04:00", URI: `https://pbs.invalid/${encodeURIComponent(title)}/master.m3u8`, mp4: "https://pbs.invalid/a.mp4",
  closedCaptions: [{ URI: "https://pbs.invalid/c.vtt", language: "en", format: "WebVTT" }], drm: { hls_uri: null } }, extra);

function world(opts = {}) {
  const episodes = opts.tmdb || [{ name: "First Sleepover", season_number: 1, episode_number: 1, air_date: "1996-11-15" }];
  const pbs = opts.pbs || [item("First Sleepover/New Year's Eve")];
  const json = (d) => new Response(JSON.stringify(d), { headers: { "content-type": "application/json" } });
  return async (url) => {
    url = String(url);
    if (opts.fail && url.includes(opts.fail)) return new Response("", { status: 503 });
    let m;
    if (url.includes("/search/tv")) return json({ results: opts.editions || [{ id: 1, name: "Arthur", genre_ids: [16] }] });
    if ((m = url.match(/\/tv\/(\d+)\/season\/(\d+)\/episode\/(\d+)/))) return json((m[1] === "1" ? episodes : opts.other).find((e) => e.season_number === +m[2] && e.episode_number === +m[3]) || {});
    if ((m = url.match(/\/tv\/(\d+)\?.*append_to_response=season/))) return json({ "season/1": { episodes: m[1] === "1" ? episodes : opts.other || [] } });
    if ((m = url.match(/\/tv\/(\d+)\?/))) return json({ name: opts.title || "Arthur", original_language: "en", genres: opts.genres || [{ id: 16 }], seasons: [{ season_number: 1 }], alternative_titles: { results: [] } });
    if (url.endsWith("/kidspbsorg/home/")) return json({ collections: { "kids-programs-tier-1": { content: opts.home || [{ slug: "arthur", title: "Arthur" }] } } });
    if (url.includes("/programs/")) return url.includes("/programs/arthur/") ? json({ object: { title: "Arthur" }, collections: { episodes: { content: pbs } } }) : new Response("", { status: 404 });
    if (url.endsWith("master.m3u8")) return new Response(MASTER(opts.audio || ["eng"]));
    if (url.endsWith("hi.m3u8")) return new Response("#EXTM3U\n#EXTINF:6,\nseg.ts\n");
    if (url.endsWith("seg.ts")) return new Response("x", { status: 206, headers: { "content-type": opts.segmentType || "video/mp2t" } });
    return new Response("", { status: 404 });
  };
}

async function run(opts, season = 1, episode = 1, type = "tv") {
  const real = global.fetch, log = console.log;
  global.fetch = world(opts);
  console.log = () => {};
  delete require.cache[FILE];
  const provider = require(FILE);
  try {
    const rows = await provider.getStreams(1, type, season, episode);
    return { rows, codes: provider.lastDiagnostics.map((d) => d.code), names: provider.lastDiagnostics.map((d) => d.name).join(" ") };
  } finally { global.fetch = real; console.log = log; }
}

test("a two-segment file serves the requested segment, with measured quality and captions", async () => {
  const r = await run();
  assert.deepEqual(r.codes, []);
  assert.equal(r.rows.length, 1);
  assert.equal(r.rows[0].name, "PBS KIDS • HD 720p • [DUB+SUB]");
  assert.match(r.rows[0].title, /combined episode file/);
  assert.equal(r.rows[0].subtitles[0].url, "https://pbs.invalid/c.vtt");
});

test("two languages are DUAL; an undetermined track is not called foreign", async () => {
  assert.match((await run({ audio: ["eng", "eng", "spa"] })).rows[0].name, /\[DUAL\]/);
  assert.match((await run({ audio: ["und"] })).rows[0].name, /\[UNK\]/);
});

test("the normal copy beats the sign-language copy, which is labelled when alone", async () => {
  const signed = item("First Sleepover/New Year's Eve (ASL)"), plain = item("First Sleepover/New Year's Eve");
  const both = await run({ pbs: [signed, plain] });
  assert.equal(both.rows[0].url, plain.URI);
  assert.doesNotMatch(both.rows[0].name, /ASL/);
  assert.match((await run({ pbs: [signed] })).rows[0].name, / • ASL$/);
});

test("another episode title is never substituted", async () => {
  const r = await run({ pbs: [item("Arthur's Eyes/Francine's Bad Hair Day")] });
  assert.deepEqual(r.rows, []);
  assert.deepEqual(r.codes, ["NO EPISODE MATCH"]);
});

test("a title repeated within the series or a reboot needs the air date", async () => {
  const repeated = [{ name: "Twin Title Here", season_number: 1, episode_number: 1, air_date: "1996-11-15" }, { name: "Twin Title Here", season_number: 1, episode_number: 2, air_date: "2005-05-05" }];
  const noDate = await run({ tmdb: repeated, pbs: [item("Twin Title Here")] });
  assert.deepEqual(noDate.codes, ["IDENTITY CONFLICT"]);
  const dated = await run({ tmdb: repeated, pbs: [item("Twin Title Here", { air_date: "1996-11-15T00:00:00-04:00" })] });
  assert.equal(dated.rows.length, 1);
  const reboot = await run({ editions: [{ id: 1, name: "Arthur", genre_ids: [16] }, { id: 2, name: "Arthur", genre_ids: [16] }], other: [{ name: "First Sleepover", season_number: 1, episode_number: 1 }] });
  assert.deepEqual(reboot.codes, ["IDENTITY CONFLICT"]);
});

test("other shows, non-animation, movies, DRM and expired copies are refused", async () => {
  assert.deepEqual((await run({ title: "Arthur Christmas Club", home: [{ slug: "arthur", title: "Arthur" }] })).codes, ["NO SERIES MATCH"]);
  assert.deepEqual((await run({ genres: [{ id: 18 }] })).codes, ["UNSUPPORTED CONTENT"]);
  assert.deepEqual((await run({}, 1, 1, "movie")).codes, ["UNSUPPORTED CONTENT"]);
  assert.deepEqual((await run({ pbs: [item("First Sleepover", { drm: { hls_uri: "https://pbs.invalid/drm" } })] })).codes, ["NO SOURCE FOUND"]);
  assert.deepEqual((await run({ pbs: [item("First Sleepover", { expire_date: "2000-01-01T00:00:00Z" })] })).codes, ["NO SOURCE FOUND"]);
});

test("failures are typed, leak no URL and return no rows", async () => {
  for (const [opts, code] of [[{ fail: "/home/" }, "HTTP 503"], [{ fail: "/search/tv" }, "METADATA FAILED"], [{ segmentType: "text/html", pbs: [item("First Sleepover", { mp4: null })] }, "NO VALID MEDIA"]]) {
    const r = await run(opts);
    assert.deepEqual(r.rows, []);
    assert.deepEqual(r.codes, [code]);
    assert.doesNotMatch(r.names, /https?:/);
  }
});
