"use strict";

// Pluto TV (first-party on-demand catalog) provider for Limitless Nexus.
// Source family: Pluto's own anonymous session API + stitcher HLS. No third-party extractor, no remote code.
// Independent of WCO, KissKH, NetMirror/MovieBox/Vidlink (Aoneroom), Tubi, AsiaFlix and AniKoto.
// Scope: Western series that Pluto's VOD catalog actually carries (verified 2026-12-04: Daria). Everything else
// fails closed with an internal typed diagnostic; nothing is guessed.
//
// Diagnostics: Nuvio has no verified typed non-playable row, so failures are returned as `[]` and recorded in a
// sanitized internal log (`module.exports.lastDiagnostics`). See research/cartoon-expansion/DIAGNOSTICS.md.

const PROVIDER = "Pluto TV";
const TMDB_KEY = "1c29a5198ee1854bd5eb45dbe8d17d92"; // same public key used by the other Limitless providers
const TMDB = "https://api.themoviedb.org/3";
const BOOT = "https://boot.pluto.tv/v4/start";
const SEARCH_LIMIT = 12;
const TOTAL_BUDGET_MS = 28000; // well below the 60 s Desktop host limit
const REQUEST_MS = 9000;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const diagnostics = [];

function safe(text, max) {
  return String(text == null ? "" : text)
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[\u0000-\u001f\u007f<>`]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max || 80);
}

function record(code, detail, season, episode) {
  const ctx = season != null && episode != null ? `S${season}E${episode}` : "";
  const explanation = safe([detail, ctx].filter(Boolean).join(" • "), 120);
  const name = `${PROVIDER} • DIAG ${code} • ${explanation}`.slice(0, 240);
  diagnostics.push({ name, code, at: Date.now() });
  if (diagnostics.length > 20) diagnostics.shift();
  try { console.log("[PlutoTV] " + name); } catch (_) { /* logging is best effort */ }
}

class Failure extends Error {
  constructor(code, detail) { super(code); this.code = code; this.detail = detail; }
}

function deadlineFetch(url, options, deadline) {
  const left = deadline - Date.now();
  if (left <= 300) return Promise.reject(new Failure("TIMEOUT", "Invocation deadline"));
  const ms = Math.min(REQUEST_MS, left);
  let timer;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const opts = Object.assign({}, options || {});
  if (controller) opts.signal = controller.signal;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => { if (controller) { try { controller.abort(); } catch (_) {} } reject(new Failure("TIMEOUT", "Request timed out")); }, ms);
  });
  return Promise.race([fetch(url, opts), timeout]).then(
    (res) => { clearTimeout(timer); return res; },
    (err) => {
      clearTimeout(timer);
      if (err instanceof Failure) throw err;
      throw new Failure("NETWORK FAILED", "Connection failed");
    }
  );
}

function httpFailure(status, stage) {
  if (status === 403 || status === 429 || status === 503) return new Failure(`HTTP ${status}`, stage);
  return new Failure("EXTRACTION FAILED", `${stage} HTTP ${status}`);
}

async function getJson(url, headers, deadline, stage) {
  const res = await deadlineFetch(url, { headers: Object.assign({ "User-Agent": UA, Accept: "application/json" }, headers || {}) }, deadline);
  if (!res.ok) throw httpFailure(res.status, stage);
  try { return await res.json(); } catch (_) { throw new Failure("EXTRACTION FAILED", `${stage} returned invalid JSON`); }
}

function norm(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function uuid() {
  const hex = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += "-";
    else if (i === 14) out += "4";
    else out += hex[Math.floor(Math.random() * 16)];
  }
  return out;
}

async function resolveTmdb(tmdbId, season, episode, deadline) {
  let show, ep;
  try {
    show = await getJson(`${TMDB}/tv/${encodeURIComponent(tmdbId)}?api_key=${TMDB_KEY}`, null, deadline, "metadata");
    ep = await getJson(`${TMDB}/tv/${encodeURIComponent(tmdbId)}/season/${season}/episode/${episode}?api_key=${TMDB_KEY}`, null, deadline, "metadata");
  } catch (e) {
    if (e instanceof Failure && e.code === "EXTRACTION FAILED") throw new Failure("METADATA FAILED", "TMDB lookup");
    if (e instanceof Failure && /^HTTP (404)/.test(e.code)) throw new Failure("METADATA FAILED", "TMDB episode not found");
    throw e;
  }
  if (!show || !show.name || !ep || !ep.name || Number(ep.season_number) !== Number(season) || Number(ep.episode_number) !== Number(episode)) {
    throw new Failure("METADATA FAILED", "Conflicting TMDB episode data");
  }
  const titles = [show.name, show.original_name].filter(Boolean);
  return { title: show.name, titles: [...new Set(titles.map(norm))], year: String(show.first_air_date || "").slice(0, 4), episodeName: ep.name, lang: show.original_language };
}

async function bootSession(deadline) {
  const qs = new URLSearchParams({
    appName: "web", appVersion: "9.0.0", deviceVersion: "120.0.0", deviceModel: "web", deviceMake: "chrome",
    deviceType: "web", clientID: uuid(), clientModelNumber: "1.0.0", serverSideAds: "false"
  });
  const boot = await getJson(`${BOOT}?${qs.toString()}`, null, deadline, "session");
  if (!boot || !boot.sessionToken || !boot.servers || !boot.servers.vod || !boot.servers.stitcher || !boot.stitcherParams) {
    throw new Failure("EXTRACTION FAILED", "Session response incomplete");
  }
  return boot;
}

async function findSeries(boot, meta, deadline) {
  const auth = { Authorization: `Bearer ${boot.sessionToken}` };
  const base = (boot.servers.search || "https://service-media-search.clusters.pluto.tv").replace(/\/+$/, "");
  const seen = new Map();
  for (const term of [meta.title].concat(meta.titles).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 2)) {
    const data = await getJson(`${base}/v1/search?${new URLSearchParams({ q: term, limit: String(SEARCH_LIMIT) }).toString()}`, auth, deadline, "series search");
    for (const item of (data && data.data) || []) {
      if (item && item.type === "series" && item.id && item.name) seen.set(item.id, item);
    }
  }
  // Exact normalized title only: a similarly named Pluto series (e.g. "Daria" vs. "Darla's ...") is not an identity proof.
  const exact = [...seen.values()].filter((item) => meta.titles.includes(norm(item.name)));
  if (!exact.length) throw new Failure("NO SERIES MATCH", "Not in Pluto on-demand catalog");
  if (exact.length > 1) throw new Failure("IDENTITY CONFLICT", "Multiple exact series matches");
  return { series: exact[0], auth };
}

async function findEpisode(boot, found, meta, season, episode, deadline) {
  const vod = boot.servers.vod.replace(/\/+$/, "");
  const data = await getJson(`${vod}/v4/vod/series/${encodeURIComponent(found.series.id)}/seasons?${new URLSearchParams({ offset: "0", limit: "100" }).toString()}`, found.auth, deadline, "episode index");
  const seasons = (data && data.seasons) || [];
  const wanted = norm(meta.episodeName);
  const candidates = [];
  for (const s of seasons) {
    for (const e of (s && s.episodes) || []) {
      if (e && e._id && e.name) candidates.push({ s: Number(s.number), e, n: Number(e.number) });
    }
  }
  if (!candidates.length) throw new Failure("NO EPISODE MATCH", "Pluto episode index empty");
  // Identity proof = exact TMDB episode title AND consistent coordinates (season number, or Pluto's season*100+episode).
  const byTitle = candidates.filter((c) => norm(c.e.name) === wanted);
  const coordOk = (c) => c.s === Number(season) || c.n === Number(season) * 100 + Number(episode);
  const good = byTitle.filter(coordOk);
  if (good.length === 1) return good[0].e;
  if (good.length > 1) {
    const exactNum = good.filter((c) => c.n === Number(season) * 100 + Number(episode));
    if (exactNum.length === 1) return exactNum[0].e;
    throw new Failure("IDENTITY CONFLICT", "Duplicate episode titles");
  }
  const byNumber = candidates.filter((c) => c.n === Number(season) * 100 + Number(episode));
  if (byTitle.length || byNumber.length) throw new Failure("IDENTITY CONFLICT", "Episode title/number disagree");
  throw new Failure("NO EPISODE MATCH", "Episode not in Pluto series");
}

function parseMaster(text) {
  const lines = String(text || "").split(/\r?\n/);
  if (!/^#EXTM3U/.test(lines[0] || "")) return null;
  const out = { variants: [], audio: [], subs: [] };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("#EXT-X-STREAM-INF:")) {
      const bw = Number((line.match(/BANDWIDTH=(\d+)/) || [])[1] || 0);
      const res = line.match(/RESOLUTION=(\d+)x(\d+)/);
      out.variants.push({ bandwidth: bw, width: res ? Number(res[1]) : 0, height: res ? Number(res[2]) : 0, uri: lines[i + 1] });
    } else if (line.startsWith("#EXT-X-MEDIA:")) {
      const type = (line.match(/TYPE=([A-Z-]+)/) || [])[1];
      const lang = ((line.match(/LANGUAGE="([^"]*)"/) || [])[1] || "").toLowerCase();
      if (type === "AUDIO") out.audio.push(lang);
      if (type === "SUBTITLES") out.subs.push(lang);
    }
  }
  return out;
}

function qualityLabel(height) {
  if (height >= 4320) return `2x4K 8K ${height}p`;
  if (height >= 2160) return `4K ${height}p`;
  if (height >= 1440) return `Enhanced QHD ${height}p`;
  if (height >= 1080) return `FHD ${height}p`;
  if (height >= 720) return `HD ${height}p`;
  if (height >= 540) return `HD-Low ${height}p`;
  if (height >= 480) return `SD ${height}p`;
  if (height >= 360) return `SD-Low ${height}p`;
  if (height > 0) return `SD-Very Low ${height}p`;
  return "Unknown Auto";
}

async function validateAndBuild(boot, episode, meta, deadline) {
  const stitcher = boot.servers.stitcher.replace(/\/+$/, "");
  const masterUrl = `${stitcher}/v2/stitch/hls/episode/${encodeURIComponent(episode._id)}/master.m3u8?${boot.stitcherParams}`;
  const headers = { "User-Agent": UA, Authorization: `Bearer ${boot.sessionToken}` };
  const res = await deadlineFetch(masterUrl, { headers }, deadline);
  if (!res.ok) throw httpFailure(res.status, "player");
  const master = parseMaster(await res.text());
  if (!master || !master.variants.length) throw new Failure("PLAYER FAILED", "Master playlist invalid");

  // Validate the highest-bandwidth child playlist and first segment (HTTP 200 alone is not proof).
  const best = master.variants.slice().sort((a, b) => b.bandwidth - a.bandwidth)[0];
  const childUrl = new URL(best.uri, masterUrl).toString();
  const cres = await deadlineFetch(childUrl, { headers }, deadline);
  if (!cres.ok) throw httpFailure(cres.status, "player");
  const child = await cres.text();
  const segment = (child.match(/#EXTINF:[^\n]*\n(\S+)/) || [])[1];
  if (!/^#EXTM3U/.test(child) || !segment) throw new Failure("NO VALID MEDIA", "Child playlist has no segments");
  const sres = await deadlineFetch(new URL(segment, childUrl).toString(), { headers: { "User-Agent": UA, Range: "bytes=0-1023" } }, deadline);
  const ctype = String((sres.headers && sres.headers.get && sres.headers.get("content-type")) || "").toLowerCase();
  if ((sres.status !== 200 && sres.status !== 206) || /text\/html|json/.test(ctype)) throw new Failure("NO VALID MEDIA", "First segment invalid");

  // Quality: the master carries no RESOLUTION and we cannot decrypt/measure segments here, so use the largest
  // advertised height only if the master actually states one; otherwise Unknown Auto (never invent 720p/1080p).
  const height = Math.max(0, ...master.variants.map((v) => v.height));
  // Audio: English only when the stream's own audio rendition says so (or content is English with a single default track).
  const englishAudio = master.audio.includes("en") || master.audio.includes("eng");
  const tag = englishAudio ? "[DUB]" : "[UNK]";
  return {
    name: `${PROVIDER} • ${qualityLabel(height)} • ${tag}`,
    title: `${meta.title} • ${meta.episodeName}`,
    url: masterUrl,
    quality: height ? `${height}p` : "Auto",
    language: englishAudio ? "English" : undefined,
    headers,
    behaviorHints: { notWebReady: false },
    provider: "pluto-tv"
  };
}

async function getStreams(inputId, mediaType, season, episode) {
  const started = Date.now();
  const deadline = started + TOTAL_BUDGET_MS;
  const s = Number(season == null ? 1 : season);
  const e = Number(episode == null ? 1 : episode);
  try {
    if (String(mediaType) !== "tv") { record("UNSUPPORTED CONTENT", "Series only"); return []; }
    if (!/^\d+$/.test(String(inputId))) { record("METADATA FAILED", "Numeric TMDB id required"); return []; }
    const meta = await resolveTmdb(inputId, s, e, deadline);
    const boot = await bootSession(deadline);
    const found = await findSeries(boot, meta, deadline);
    const ep = await findEpisode(boot, found, meta, s, e, deadline);
    const row = await validateAndBuild(boot, ep, meta, deadline);
    return [row];
  } catch (err) {
    if (err instanceof Failure) record(err.code, err.detail, s, e);
    else record("RUNTIME ERROR", "Unexpected resolver failure", s, e);
    return [];
  }
}

module.exports = {
  getStreams,
  get lastDiagnostics() { return diagnostics.slice(); },
  __test: { norm, parseMaster, qualityLabel, findEpisode, findSeries, resolveTmdb }
};
