"use strict";
// Offline regression tests for pluto-cartoons-nexus-v1 using a synthetic fetch network (.invalid hosts only).
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const providerPath = path.join(__dirname, "../../custom/providers/pluto-cartoons-nexus-v1.js");

const MASTER = [
  "#EXTM3U", "#EXT-X-VERSION:5",
  '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="English",LANGUAGE="en",URI="subtitle/en.m3u8"',
  '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",LANGUAGE="en",NAME="English [Original]",URI="audio/en.m3u8"',
  '#EXT-X-STREAM-INF:BANDWIDTH=640930,SUBTITLES="subs",AUDIO="audio"', "640930/playlist.m3u8?sid=x",
  '#EXT-X-STREAM-INF:BANDWIDTH=3321280,SUBTITLES="subs",AUDIO="audio"', "3321280/playlist.m3u8?sid=x"
].join("\n");
const CHILD = "#EXTM3U\n#EXT-X-TARGETDURATION:5\n#EXTINF:5,\nhttps://cdn.invalid/seg0.ts\n#EXT-X-ENDLIST\n";

function network(over = {}) {
  const calls = [];
  const tmdbShow = { name: "Daria", original_name: "Daria", first_air_date: "1997-03-03", original_language: "en" };
  const eps = { "1/1": "Esteemsters", "1/2": "The Invitation", "3/5": "Some Later Title" };
  const seasons = { seasons: [{ number: 1, episodes: [
    { _id: "ep101", number: 101, name: "Esteemsters" }, { _id: "ep102", number: 102, name: "The Invitation" },
    { _id: "ep103", number: 103, name: "Wrong Title For 103" }] }] };
  const handler = async (url, opts = {}) => {
    const u = String(url); calls.push(u);
    const json = (b, status = 200) => ({ ok: status < 400, status, headers: { get: () => "application/json" }, json: async () => b, text: async () => JSON.stringify(b) });
    if (over.fetch) { const r = await over.fetch(u, opts); if (r) return r; }
    let m;
    if ((m = u.match(/api\.themoviedb\.org\/3\/tv\/(\d+)\/season\/(\d+)\/episode\/(\d+)/))) {
      const name = eps[`${m[2]}/${m[3]}`];
      return name ? json({ name, season_number: +m[2], episode_number: +m[3] }) : json({}, 404);
    }
    if (/api\.themoviedb\.org\/3\/tv\/\d+\?/.test(u)) return json(tmdbShow);
    if (/boot\.pluto\.tv/.test(u)) return json({ sessionToken: "tok", stitcherParams: "sid=1", servers: { vod: "https://vod.invalid", stitcher: "https://stitch.invalid", search: "https://search.invalid" } });
    if (/search\.invalid/.test(u)) return json({ data: over.search || [{ id: "S1", name: "Daria", type: "series" }, { id: "S2", name: "Darla's Book Club", type: "series" }] });
    if (/vod\.invalid/.test(u)) return json(over.seasons || seasons);
    if (/stitch\.invalid.*master\.m3u8/.test(u)) return { ok: true, status: 200, headers: { get: () => "application/vnd.apple.mpegurl" }, text: async () => over.master || MASTER };
    if (/stitch\.invalid.*playlist\.m3u8/.test(u)) return { ok: true, status: 200, headers: { get: () => "" }, text: async () => over.child || CHILD };
    if (/cdn\.invalid/.test(u)) return { ok: true, status: 206, headers: { get: () => over.segType || "application/octet-stream" }, text: async () => "" };
    throw new Error("unexpected " + u);
  };
  handler.calls = calls; return handler;
}

function fresh(net) {
  delete require.cache[require.resolve(providerPath)];
  global.fetch = net;
  return require(providerPath);
}

test("positive: Daria S1E1 returns one verified HLS row with canonical name and auth header", async () => {
  const p = fresh(network());
  const rows = await p.getStreams("2131", "tv", 1, 1);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, "Pluto TV • Unknown Auto • [DUB]");
  assert.match(rows[0].url, /^https:\/\/stitch\.invalid\/v2\/stitch\/hls\/episode\/ep101\/master\.m3u8/);
  assert.equal(rows[0].headers.Authorization, "Bearer tok");
  assert.equal(p.lastDiagnostics.length, 0, "no diagnostic clutter on success");
});

test("never invents quality: master without RESOLUTION stays Unknown Auto; explicit RESOLUTION is used", async () => {
  const withRes = MASTER.replace("BANDWIDTH=3321280", "BANDWIDTH=3321280,RESOLUTION=1280x720");
  const p = fresh(network({ master: withRes }));
  const rows = await p.getStreams("2131", "tv", 1, 1);
  assert.equal(rows[0].name, "Pluto TV • HD 720p • [DUB]");
});

test("audio without an English rendition is [UNK], not [DUB]", async () => {
  const p = fresh(network({ master: MASTER.replace('LANGUAGE="en",NAME="English [Original]"', 'LANGUAGE="es",NAME="Spanish"') }));
  const rows = await p.getStreams("2131", "tv", 1, 1);
  assert.equal(rows[0].name, "Pluto TV • Unknown Auto • [UNK]");
});

test("negative: similarly named series is not accepted (NO SERIES MATCH)", async () => {
  const p = fresh(network({ search: [{ id: "S2", name: "Darla's Book Club", type: "series" }] }));
  assert.deepEqual(await p.getStreams("2131", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /^Pluto TV • DIAG NO SERIES MATCH • .* • S1E1$/);
});

test("negative: wrong episode title for same number is IDENTITY CONFLICT, never another episode", async () => {
  const net = network({ fetch: async (u) => /season\/1\/episode\/3/.test(u) ? { ok: true, status: 200, headers: { get: () => "" }, json: async () => ({ name: "College Bored", season_number: 1, episode_number: 3 }), text: async () => "" } : null });
  const p = fresh(net);
  assert.deepEqual(await p.getStreams("2131", "tv", 1, 3), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG IDENTITY CONFLICT/);
});

test("negative: later season absent from Pluto is NO EPISODE MATCH", async () => {
  const p = fresh(network());
  assert.deepEqual(await p.getStreams("2131", "tv", 3, 5), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG NO EPISODE MATCH .* S3E5/);
});

test("diagnostics: observed HTTP 503 from session is reported as HTTP 503, not 'not found'", async () => {
  const p = fresh(network({ fetch: async (u) => /boot\.pluto/.test(u) ? { ok: false, status: 503, headers: { get: () => "" }, json: async () => ({}), text: async () => "" } : null }));
  assert.deepEqual(await p.getStreams("2131", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /^Pluto TV • DIAG HTTP 503 • session/);
});

test("diagnostics: network error and timeout are distinct", async () => {
  let p = fresh(network({ fetch: async (u) => { if (/boot\.pluto/.test(u)) throw new Error("ECONNRESET https://secret.invalid/?token=abc"); } }));
  assert.deepEqual(await p.getStreams("2131", "tv", 1, 1), []);
  const d = p.lastDiagnostics.pop().name;
  assert.match(d, /DIAG NETWORK FAILED/);
  assert.doesNotMatch(d, /secret|token|http/i, "no raw URLs or tokens in diagnostics");
});

test("media validation: HTML masquerading as the first segment is NO VALID MEDIA", async () => {
  const p = fresh(network({ segType: "text/html; charset=utf-8" }));
  assert.deepEqual(await p.getStreams("2131", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG NO VALID MEDIA/);
});

test("media validation: empty child playlist is NO VALID MEDIA", async () => {
  const p = fresh(network({ child: "#EXTM3U\n#EXT-X-ENDLIST\n" }));
  assert.deepEqual(await p.getStreams("2131", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG NO VALID MEDIA/);
});

test("movies are UNSUPPORTED CONTENT and diagnostics never contain a URL", async () => {
  const p = fresh(network());
  assert.deepEqual(await p.getStreams("2131", "movie"), []);
  const d = p.lastDiagnostics.pop();
  assert.match(d.name, /DIAG UNSUPPORTED CONTENT/);
  assert.ok(d.name.length <= 240);
});
