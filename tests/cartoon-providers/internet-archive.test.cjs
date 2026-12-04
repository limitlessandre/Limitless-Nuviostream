"use strict";
// Offline regression tests for internet-archive-cartoons-nexus-v1 (synthetic fetch network, .invalid-safe data).
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const providerPath = path.join(__dirname, "../../custom/providers/internet-archive-cartoons-nexus-v1.js");

function mp4Bytes() { const b = new Uint8Array(64); b.set([0, 0, 0, 32, 0x66, 0x74, 0x79, 0x70], 0); return b.buffer; }

function network(over = {}) {
  const calls = [];
  const items = over.items || {
    "show-s1": { metadata: { title: "Example Show Season 1" }, files: [
      { name: "S1E1 - Pilot Episode.mp4", height: "1080", width: "1920", format: "MPEG4" },
      { name: "S1E1 - Pilot Episode.ia.mp4", height: "480", width: "854", format: "h.264 IA" },
      { name: "S1E1 - Pilot Episode.720.mp4", height: "720", width: "1280", format: "MPEG4" },
      { name: "S1E1 - Pilot Episode.srt", format: "SubRip" },
      { name: "S1E2 - Second Episode.mp4", height: "1080", width: "1920", format: "MPEG4" },
      { name: "S1E3 - Wrong Name.mp4", height: "1080", width: "1920", format: "MPEG4" },
      { name: "S1E4 - Fourth Thing [legendado].mp4", height: "480", width: "854", format: "h.264" }
    ] }
  };
  const handler = async (url, opts = {}) => {
    const u = String(url); calls.push(u);
    const json = (b, status = 200) => ({ ok: status < 400, status, headers: { get: () => "application/json" }, json: async () => b, text: async () => JSON.stringify(b) });
    if (over.fetch) { const r = await over.fetch(u, opts); if (r) return r; }
    let m;
    if ((m = u.match(/themoviedb\.org\/3\/tv\/(\d+)\/season\/(\d+)\/episode\/(\d+)/))) {
      const names = { "1/1": "Pilot Episode", "1/2": "Second Episode", "1/3": "Third Thing", "1/4": "Fourth Thing" };
      return names[`${m[2]}/${m[3]}`] ? json({ name: names[`${m[2]}/${m[3]}`], season_number: +m[2], episode_number: +m[3] }) : json({}, 404);
    }
    if (/themoviedb\.org\/3\/tv\/\d+\?/.test(u)) return json({ name: "Example Show", original_name: "Example Show", original_language: over.lang || "en", first_air_date: "2020-01-01" });
    if (/advancedsearch\.php/.test(u)) return json({ response: { docs: over.docs || [
      { identifier: "show-s1", title: "Example Show Season 1", downloads: 500 },
      { identifier: "show-react", title: "Example Show reaction video", downloads: 99999 },
      { identifier: "show-fr", title: "Example Show (Latino)", downloads: 5000 }] } });
    if ((m = u.match(/archive\.org\/metadata\/([^/?]+)/))) return items[m[1]] ? json(items[m[1]]) : json({}, 404);
    if (/archive\.org\/download\//.test(u)) return over.media ? over.media(u) : { ok: true, status: 206, headers: { get: () => "video/mp4" }, arrayBuffer: async () => mp4Bytes() };
    throw new Error("unexpected " + u);
  };
  handler.calls = calls; return handler;
}
function fresh(net) { delete require.cache[require.resolve(providerPath)]; global.fetch = net; return require(providerPath); }

test("positive: two highest distinct verified qualities, canonical names, no diagnostics", async () => {
  const p = fresh(network());
  const rows = await p.getStreams("1", "tv", 1, 1);
  assert.deepEqual(rows.map((r) => r.name), ["Internet Archive • FHD 1080p • [DUB+SUB]", "Internet Archive • HD 720p • [DUB+SUB]"], "480p is the third tier and must be omitted");
  assert.equal(p.lastDiagnostics.length, 0);
  assert.ok(rows.every((r) => /^https:\/\/archive\.org\/download\/show-s1\//.test(r.url)));
});

test("subtitle language is never assumed: unlabeled .srt is 'und'", async () => {
  const p = fresh(network());
  const rows = await p.getStreams("1", "tv", 1, 1);
  assert.equal(rows[0].subtitles[0].language, "und");
});

test("only one tier available: returns that tier, [DUB] without subtitles", async () => {
  const p = fresh(network());
  const rows = await p.getStreams("1", "tv", 1, 2);
  assert.deepEqual(rows.map((r) => r.name), ["Internet Archive • FHD 1080p • [DUB]"]);
});

test("wrong episode title on the requested coordinate is IDENTITY CONFLICT, never returned", async () => {
  const p = fresh(network());
  assert.deepEqual(await p.getStreams("1", "tv", 1, 3), []);
  assert.match(p.lastDiagnostics.pop().name, /^Internet Archive • DIAG IDENTITY CONFLICT/);
});

test("hard-sub/foreign-marked files ([legendado]) are rejected", async () => {
  const p = fresh(network());
  assert.deepEqual(await p.getStreams("1", "tv", 1, 4), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG (NO EPISODE MATCH|IDENTITY CONFLICT)/);
});

test("reaction/foreign-titled items are never searched for files", async () => {
  const net = network();
  const p = fresh(net);
  await p.getStreams("1", "tv", 1, 1);
  assert.ok(!net.calls.some((u) => /metadata\/show-react|metadata\/show-fr/.test(u)));
});

test("missing episode in a healthy catalog is NO EPISODE MATCH", async () => {
  const p = fresh(network({ items: { "show-s1": { metadata: {}, files: [] } } }));
  assert.deepEqual(await p.getStreams("1", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG NO EPISODE MATCH .* S1E1$/);
});

test("access-restricted item is reported as HTTP 403, not 'not found'", async () => {
  const p = fresh(network({ items: { "show-s1": { metadata: { "access-restricted-item": "true" }, files: [{ name: "S1E1 - Pilot Episode.mp4", height: "1080" }] } } }));
  assert.deepEqual(await p.getStreams("1", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG HTTP 403/);
});

test("HTTP 503 from the catalog search is reported as HTTP 503", async () => {
  const p = fresh(network({ fetch: async (u) => /advancedsearch/.test(u) ? { ok: false, status: 503, headers: { get: () => "" }, json: async () => ({}) } : null }));
  assert.deepEqual(await p.getStreams("1", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG HTTP 503 • catalog search/);
});

test("media validation: HTML masquerading as MP4 is NO VALID MEDIA", async () => {
  const p = fresh(network({ media: () => ({ ok: true, status: 200, headers: { get: () => "text/html" }, arrayBuffer: async () => new TextEncoder().encode("<html>nope</html>").buffer }) }));
  assert.deepEqual(await p.getStreams("1", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG NO VALID MEDIA/);
});

test("media validation: bytes without ftyp signature are rejected", async () => {
  const p = fresh(network({ media: () => ({ ok: true, status: 206, headers: { get: () => "video/mp4" }, arrayBuffer: async () => new Uint8Array(64).buffer }) }));
  assert.deepEqual(await p.getStreams("1", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG NO VALID MEDIA/);
});

test("non-English original series is UNSUPPORTED CONTENT (no audio-language guess)", async () => {
  const p = fresh(network({ lang: "ja" }));
  assert.deepEqual(await p.getStreams("1", "tv", 1, 1), []);
  assert.match(p.lastDiagnostics.pop().name, /DIAG UNSUPPORTED CONTENT/);
});

test("network failure diagnostics carry no URL/secret text", async () => {
  const p = fresh(network({ fetch: async (u) => { if (/advancedsearch/.test(u)) throw new Error("ECONNRESET https://x.invalid/?token=abc"); } }));
  await p.getStreams("1", "tv", 1, 1);
  const d = p.lastDiagnostics.pop().name;
  assert.match(d, /DIAG NETWORK FAILED/);
  assert.doesNotMatch(d, /token|http|invalid/i);
});

test("coordinate parsing and title normalization helpers", () => {
  const p = fresh(network());
  assert.deepEqual(p.__test.coordsOf("Season 1/Show - S01E05 - Name.mp4"), { s: 1, e: 5 });
  assert.deepEqual(p.__test.coordsOf("S1E12 - Summerween.mp4"), { s: 1, e: 12 });
  assert.equal(p.__test.coordsOf("no coordinates here.mp4"), null);
  assert.equal(p.__test.norm("Ren & Stimpy: Höek!"), "ren and stimpy hoek");
});
