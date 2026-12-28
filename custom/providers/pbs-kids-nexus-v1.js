"use strict";

// PBS KIDS (first-party free video) provider for Limitless Nexus.
// Source: the public content API behind pbskids.org. No login, no key, no DRM items, no remote code.
// Scope: animated series PBS KIDS publishes (US service; availability rotates through expire dates).
//
// Identity: PBS gives no season/episode numbers, so an episode is bound by (1) exact series title and
// (2) the TMDB title of the requested season/episode, including "A/B" two-segment files. A title that
// is not unique across the series (or a same-named edition) needs a matching first-air date.
// Failures return [] and are recorded in `module.exports.lastDiagnostics` (Nuvio has no error row).

const PROVIDER = "PBS KIDS";
const TMDB_KEY = "1c29a5198ee1854bd5eb45dbe8d17d92";
const TMDB = "https://api.themoviedb.org/3";
const PBS = "https://content.services.pbskids.org/v2/kidspbsorg";
const TOTAL_BUDGET_MS = 28000;
const REQUEST_MS = 9000;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const diagnostics = [];

function safe(text, max) {
  return String(text == null ? "" : text).replace(/https?:\/\/\S+/gi, "").replace(/[\u0000-\u001f\u007f<>`]/g, " ").replace(/\s+/g, " ").trim().slice(0, max || 80);
}

function record(code, detail, season, episode) {
  const ctx = season != null && episode != null ? `S${season}E${episode}` : "";
  const name = `${PROVIDER} • DIAG ${code} • ${safe([detail, ctx].filter(Boolean).join(" • "), 120)}`.slice(0, 240);
  diagnostics.push({ name, code, at: Date.now() });
  if (diagnostics.length > 20) diagnostics.shift();
  try { console.log("[PBSKids] " + name); } catch (_) { /* logging is best effort */ }
}

class Failure extends Error {
  constructor(code, detail) { super(code); this.code = code; this.detail = detail; }
}

function deadlineFetch(url, options, deadline) {
  const left = deadline - Date.now();
  if (left <= 300) return Promise.reject(new Failure("TIMEOUT", "Invocation deadline"));
  let timer;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const opts = Object.assign({}, options || {});
  if (controller) opts.signal = controller.signal;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => { if (controller) { try { controller.abort(); } catch (_) {} } reject(new Failure("TIMEOUT", "Request timed out")); }, Math.min(REQUEST_MS, left));
  });
  return Promise.race([fetch(url, opts), timeout]).then(
    (res) => { clearTimeout(timer); return res; },
    (err) => { clearTimeout(timer); throw err instanceof Failure ? err : new Failure("NETWORK FAILED", "Connection failed"); }
  );
}

function httpFailure(status, stage) {
  if (status === 403 || status === 429 || status === 503) return new Failure(`HTTP ${status}`, stage);
  return new Failure("EXTRACTION FAILED", `${stage} HTTP ${status}`);
}

async function getJson(url, deadline, stage) {
  const res = await deadlineFetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } }, deadline);
  if (!res.ok) throw httpFailure(res.status, stage);
  try { return await res.json(); } catch (_) { throw new Failure("EXTRACTION FAILED", `${stage} returned invalid JSON`); }
}

function key(text) {
  return String(text || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/['’‘]/g, "").replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/^(?:the|a|an) /, "").replace(/ /g, "");
}

function segments(title) {
  return String(title || "").split(/\s*(?:\/|;|\|)\s*/).map(key).filter(Boolean);
}

// PBS publishes sign-language copies as separate entries with an "(ASL)" suffix.
const SIGNED = /\s*\(ASL\)\s*$/i;

function generic(title) {
  return /^(?:episode|ep|chapter|part)?\d*$/.test(key(title));
}

// One typo (substitution, insertion, deletion or swapped letters) in a long title; numbers must agree.
function nearly(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 10 || Math.abs(a.length - b.length) > 1 || a.replace(/\D/g, "") !== b.replace(/\D/g, "")) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  const swapped = x.length === y.length && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2);
  return swapped || x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
}

// 2 = same segments, 1 = the PBS file bundles the requested episode with another, 0 = different.
function matchTitle(pbsTitle, wanted) {
  if (generic(wanted)) return 0;
  const have = segments(String(pbsTitle || "").replace(SIGNED, "")), need = segments(wanted);
  if (!need.length || !need.every((n) => have.some((h) => nearly(h, n)))) return 0;
  return have.length === need.length ? 2 : 1;
}

function dayGap(a, b) {
  const x = Date.parse(String(a || "").slice(0, 10)), y = Date.parse(String(b || "").slice(0, 10));
  return Number.isFinite(x) && Number.isFinite(y) ? Math.abs(x - y) / 86400000 : null;
}

async function tmdb(path, deadline) {
  try {
    return await getJson(`${TMDB}/${path}${path.includes("?") ? "&" : "?"}api_key=${TMDB_KEY}`, deadline, "metadata");
  } catch (e) {
    if (e.code === "TIMEOUT" || e.code === "NETWORK FAILED") throw e;
    throw new Failure("METADATA FAILED", "TMDB lookup");
  }
}

// Every numbered episode of a series (20 seasons per request, 40 seasons at most).
async function allEpisodes(id, show, deadline) {
  const numbers = (show.seasons || []).map((s) => s.season_number).filter((n) => n > 0).slice(0, 40);
  const out = [];
  for (let i = 0; i < numbers.length; i += 20) {
    const chunk = numbers.slice(i, i + 20);
    const data = await tmdb(`tv/${id}?append_to_response=${chunk.map((n) => `season/${n}`).join(",")}`, deadline);
    for (const n of chunk) for (const e of ((data[`season/${n}`] || {}).episodes || [])) out.push(e);
  }
  return out;
}

async function findProgram(names, deadline) {
  const keys = names.map(key).filter(Boolean);
  const home = await getJson(`${PBS}/home/`, deadline, "catalogue");
  const found = new Map();
  for (const [name, group] of Object.entries((home && home.collections) || {})) {
    if (!name.startsWith("kids-programs")) continue;
    for (const p of group.content || []) if (p && p.slug && keys.includes(key(p.title))) found.set(p.slug, p.title);
  }
  if (found.size > 1) throw new Failure("IDENTITY CONFLICT", "Several PBS programs share the title");
  // Older programs are not listed on the home page; try the title's own slug and verify it.
  const slug = found.size ? [...found.keys()][0] : String(names[0] || "").toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const res = await deadlineFetch(`${PBS}/programs/${encodeURIComponent(slug)}/`, { headers: { "User-Agent": UA } }, deadline);
  if (res.status === 404) throw new Failure("NO SERIES MATCH", "Series not on PBS KIDS");
  if (!res.ok) throw httpFailure(res.status, "catalogue");
  let data;
  try { data = await res.json(); } catch (_) { throw new Failure("EXTRACTION FAILED", "catalogue returned invalid JSON"); }
  if (!data || !data.object || !keys.includes(key(data.object.title))) throw new Failure("NO SERIES MATCH", "Series not on PBS KIDS");
  return ((data.collections && data.collections.episodes && data.collections.episodes.content) || []).filter((x) => x && x.video_type === "Episode");
}

function playable(item) {
  if (!item || Object.values(item.drm || {}).some(Boolean)) return false;
  if (item.expire_date && Date.parse(item.expire_date) < Date.now()) return false;
  return /^https:\/\//.test(item.URI || "") || /^https:\/\//.test(item.mp4 || "");
}

// Same-named animated editions (for example a reboot) can reuse episode titles.
async function sharedWithAnotherEdition(id, names, wanted, deadline) {
  const data = await tmdb(`search/tv?query=${encodeURIComponent(names[0])}`, deadline);
  const others = (data.results || []).filter((r) => String(r.id) !== String(id) && key(r.name) === key(names[0]) && (r.genre_ids || []).includes(16)).slice(0, 3);
  for (const other of others) {
    const show = await tmdb(`tv/${other.id}`, deadline);
    const episodes = await allEpisodes(other.id, show, deadline);
    if (episodes.some((e) => matchTitle(wanted, e.name) || matchTitle(e.name, wanted))) return true;
  }
  return false;
}

async function pickEpisode(list, context, deadline) {
  const { id, show, names, episode } = context;
  const scored = list.map((item) => ({ item, score: matchTitle(item.title, episode.name) })).filter((x) => x.score);
  if (!scored.length) throw new Failure("NO EPISODE MATCH", "Episode title not in the PBS catalogue");
  const best = Math.max(...scored.map((x) => x.score));
  let hits = scored.filter((x) => x.score === best).map((x) => x.item);
  const unsigned = hits.filter((item) => !SIGNED.test(item.title));
  if (unsigned.length) hits = unsigned;
  const dated = (item) => { const gap = dayGap(item.air_date, episode.air_date); return gap !== null && gap <= 2; };
  const repeats = (await allEpisodes(id, show, deadline)).filter((e) => matchTitle(episode.name, e.name)).length;
  if (hits.length > 1 || repeats > 1 || await sharedWithAnotherEdition(id, names, episode.name, deadline)) hits = hits.filter(dated);
  if (hits.length !== 1) throw new Failure("IDENTITY CONFLICT", "Episode title is not unique and no air date settles it");
  if (!playable(hits[0])) throw new Failure("NO SOURCE FOUND", "PBS copy is expired or protected");
  return hits[0];
}

function parseMaster(text) {
  const lines = String(text || "").split(/\r?\n/);
  if (!/^#EXTM3U/.test(lines[0] || "")) return null;
  const out = { variants: [], audio: [] };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("#EXT-X-STREAM-INF:")) {
      out.variants.push({ height: Number((line.match(/RESOLUTION=\d+x(\d+)/) || [])[1] || 0), bandwidth: Number((line.match(/BANDWIDTH=(\d+)/) || [])[1] || 0), uri: lines[i + 1] });
    } else if (line.startsWith("#EXT-X-MEDIA:") && /TYPE=AUDIO/.test(line)) {
      const lang = ((line.match(/LANGUAGE="([^"]*)"/) || [])[1] || "").toLowerCase().slice(0, 2);
      if (lang && lang !== "un" && !out.audio.includes(lang)) out.audio.push(lang); // "und" declares nothing
    }
  }
  return out;
}

function qualityLabel(height) {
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

function captions(item) {
  const list = (item.closedCaptions || []).filter((c) => c && /^https:\/\//.test(c.URI || ""));
  const out = [];
  for (const language of [...new Set(list.map((c) => c.language).filter(Boolean))]) {
    const own = list.filter((c) => c.language === language);
    const pick = own.find((c) => c.format === "WebVTT") || own.find((c) => c.format === "SRT");
    if (pick) out.push({ url: pick.URI, language, name: language === "en" ? "English" : language });
  }
  return out;
}

async function checkHls(url, headers, deadline) {
  const res = await deadlineFetch(url, { headers }, deadline);
  if (!res.ok) throw httpFailure(res.status, "player");
  const master = parseMaster(await res.text());
  if (!master || !master.variants.length) throw new Failure("PLAYER FAILED", "Master playlist invalid");
  const base = res.url || url;
  const top = master.variants.slice().sort((a, b) => b.bandwidth - a.bandwidth)[0];
  const childUrl = new URL(top.uri, base).toString();
  const child = await deadlineFetch(childUrl, { headers }, deadline);
  if (!child.ok) throw httpFailure(child.status, "player");
  const text = await child.text();
  const segment = (text.match(/#EXTINF:[^\n]*\n(?:#[^\n]*\n)*(\S+)/) || [])[1];
  if (!/^#EXTM3U/.test(text) || !segment) throw new Failure("NO VALID MEDIA", "Child playlist has no segments");
  const first = await deadlineFetch(new URL(segment, child.url || childUrl).toString(), { headers: Object.assign({ Range: "bytes=0-1023" }, headers) }, deadline);
  const type = String((first.headers && first.headers.get && first.headers.get("content-type")) || "").toLowerCase();
  if ((first.status !== 200 && first.status !== 206) || /text\/html|json/.test(type)) throw new Failure("NO VALID MEDIA", "First segment invalid");
  return { height: Math.max(0, ...master.variants.map((v) => v.height)), audio: master.audio };
}

async function buildRow(item, context, deadline) {
  const headers = { "User-Agent": UA };
  const subtitles = captions(item);
  let url = item.URI, media = null;
  try {
    if (!url) throw new Failure("NO VALID MEDIA", "No HLS copy");
    media = await checkHls(url, headers, deadline);
  } catch (error) {
    if (!item.mp4) throw error;
    const res = await deadlineFetch(item.mp4, { headers: Object.assign({ Range: "bytes=0-1023" }, headers) }, deadline);
    const type = String((res.headers && res.headers.get && res.headers.get("content-type")) || "").toLowerCase();
    if ((res.status !== 200 && res.status !== 206) || !/^video\//.test(type)) throw error;
    url = item.mp4;
    media = { height: 0, audio: [] };
  }
  const english = media.audio.includes("en"); // only a declared track proves the language
  const tag = media.audio.length > 1 ? "[DUAL]" : english ? (subtitles.length ? "[DUB+SUB]" : "[DUB]") : media.audio.length && subtitles.length ? "[SUB]" : "[UNK]";
  const bundled = segments(item.title.replace(SIGNED, "")).length > segments(context.episode.name).length;
  return {
    name: `${PROVIDER} • ${qualityLabel(media.height)} • ${tag}${SIGNED.test(item.title) ? " • ASL" : ""}`,
    title: `${context.show.name} • ${safe(item.title, 120)}${bundled ? " (combined episode file)" : ""}`,
    url,
    quality: media.height ? `${media.height}p` : "Auto",
    language: english ? "English" : undefined,
    headers,
    subtitles,
    provider: "pbs-kids"
  };
}

async function getStreams(inputId, mediaType, season, episode) {
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const s = Number(season == null ? 1 : season);
  const e = Number(episode == null ? 1 : episode);
  try {
    if (String(mediaType) !== "tv") { record("UNSUPPORTED CONTENT", "Series only"); return []; }
    if (!/^\d+$/.test(String(inputId))) { record("METADATA FAILED", "Numeric TMDB id required"); return []; }
    const show = await tmdb(`tv/${inputId}?append_to_response=alternative_titles`, deadline);
    if (!(show.genres || []).some((g) => g.id === 16)) throw new Failure("UNSUPPORTED CONTENT", "Animated series only");
    const target = await tmdb(`tv/${inputId}/season/${s}/episode/${e}`, deadline);
    if (!target.name || Number(target.season_number) !== s || Number(target.episode_number) !== e) throw new Failure("METADATA FAILED", "Conflicting TMDB episode data");
    const alternates = ((show.alternative_titles && show.alternative_titles.results) || []).filter((t) => t.iso_3166_1 === "US").map((t) => t.title);
    const names = [show.name, show.original_name, ...alternates].filter(Boolean);
    const list = await findProgram(names, deadline);
    const context = { id: inputId, show, names, episode: target };
    const item = await pickEpisode(list, context, deadline);
    return [await buildRow(item, context, deadline)];
  } catch (err) {
    if (err instanceof Failure) record(err.code, err.detail, s, e);
    else record("RUNTIME ERROR", "Unexpected resolver failure", s, e);
    return [];
  }
}

module.exports = {
  getStreams,
  get lastDiagnostics() { return diagnostics.slice(); },
  __test: { key, matchTitle, parseMaster, qualityLabel }
};
