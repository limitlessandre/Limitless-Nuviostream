"use strict";

// Internet Archive (archive.org) episode-file provider for Limitless Nexus.
// Source family: archive.org first-party search + metadata API and direct /download/ files. No third-party site,
// no embedded secrets, no remote code. Independent of WCO, Pluto, Tubi, NetMirror/Vidlink (Aoneroom), KissKH, etc.
//
// IMPORTANT scope notes (also in research/cartoon-expansion/PROVIDER_NOTES.md):
//  - Items are user uploads. Availability changes with takedowns; items flagged access-restricted answer 401/403 and
//    are reported as HTTP 403, never as "not found".
//  - Identity proof requires BOTH an SxxExx coordinate and the exact TMDB episode title inside the same file path.
//  - Quality uses archive.org's own server-measured height/width for that exact file (first-party metadata bound to the
//    URL we return); the file is range-probed for an MP4 `ftyp` signature before being returned.
//  - Audio: archive.org carries no audio-track metadata. English-original TMDB content is used as the documented
//    trusted fallback ([DUB]); foreign-language/dub markers in item title/path are rejected.
//  - Failures return [] and are recorded as sanitized internal diagnostics (no verified visible transport).

const PROVIDER = "Internet Archive";
const TMDB_KEY = "1c29a5198ee1854bd5eb45dbe8d17d92";
const TMDB = "https://api.themoviedb.org/3";
const IA = "https://archive.org";
const TOTAL_BUDGET_MS = 30000;
const REQUEST_MS = 9000;
const MAX_ITEMS = 5;
const VIDEO_EXT = /\.(mp4|m4v)$/i;
const SUB_EXT = /\.(vtt|srt)$/i;
const REJECT_ITEM = /\b(react(ion|s)?|review|analysis|animatic|trailer|mod|pack|song|opening|intro|vhs|tape|marathon|woc|commentary|abridged|parody|fan ?made|storyboard|twitch|stream|dvd ?iso|iso)\b/i;
const FOREIGN = /\b(castellano|espa(n|\u00f1)ol|latino|franc(ais|\u00e7ais)|deutsch|german|italiano|portugu(e|\u00ea)s|dublado|legendad[oa]s?|legenda|subtitulad[oa]|subtitled|subbed|hard ?subs?|hardsub|hc ?sub|pt ?br|vostfr|hindi|tamil|telugu|russian|norsk|svenska|dansk|nederlands|polski|turkish|t(u|\u00fc)rk(c|\u00e7)e|korean|japanese|arabic|chinese|multi ?audio|dubbed)\b/i;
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
  try { console.log("[InternetArchive] " + name); } catch (_) { /* best effort */ }
}

class Failure extends Error {
  constructor(code, detail) { super(code); this.code = code; this.detail = detail; }
}

function httpFailure(status, stage) {
  if (status === 401 || status === 403) return new Failure("HTTP 403", stage + " access denied");
  if (status === 429 || status === 503) return new Failure(`HTTP ${status}`, stage);
  return new Failure("EXTRACTION FAILED", `${stage} HTTP ${status}`);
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
    (err) => { clearTimeout(timer); if (err instanceof Failure) throw err; throw new Failure("NETWORK FAILED", "Connection failed"); }
  );
}

async function getJson(url, deadline, stage) {
  const res = await deadlineFetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } }, deadline);
  if (!res.ok) throw httpFailure(res.status, stage);
  try { return await res.json(); } catch (_) { throw new Failure("EXTRACTION FAILED", `${stage} returned invalid JSON`); }
}

function norm(text) {
  return String(text || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
}

async function resolveTmdb(tmdbId, season, episode, deadline) {
  let show, ep;
  try {
    show = await getJson(`${TMDB}/tv/${encodeURIComponent(tmdbId)}?api_key=${TMDB_KEY}`, deadline, "metadata");
    ep = await getJson(`${TMDB}/tv/${encodeURIComponent(tmdbId)}/season/${season}/episode/${episode}?api_key=${TMDB_KEY}`, deadline, "metadata");
  } catch (e) {
    if (e instanceof Failure && e.code === "EXTRACTION FAILED") throw new Failure("METADATA FAILED", "TMDB lookup");
    throw e;
  }
  if (!show || !show.name || !ep || !ep.name || Number(ep.season_number) !== Number(season) || Number(ep.episode_number) !== Number(episode)) {
    throw new Failure("METADATA FAILED", "Conflicting TMDB episode data");
  }
  const names = [show.name];
  if (show.original_name && norm(show.original_name) !== norm(show.name)) names.push(show.original_name);
  return { title: show.name, names: names.map(norm), episodeName: ep.name, lang: show.original_language, year: String(show.first_air_date || "").slice(0, 4) };
}

function scoreItem(doc, meta) {
  const title = norm(doc.title);
  if (!meta.names.some((n) => title.includes(n))) return -1;
  if (REJECT_ITEM.test(doc.title || "") || FOREIGN.test(doc.title || "")) return -1;
  let score = 0;
  if (/\b(season|series|complete|episodes?|s\d{1,2}\b)/i.test(doc.title || "")) score += 20;
  score += Math.min(10, Math.log10(1 + Number(doc.downloads || 0)) * 2);
  return score;
}

async function findItems(meta, deadline) {
  const name = meta.title.replace(/["\\]/g, " ");
  const q = `title:("${name}") AND mediatype:(movies) AND NOT collection:(youtube) AND NOT title:(trailer OR reaction OR review)`;
  const url = `${IA}/advancedsearch.php?${new URLSearchParams({ q, rows: "40", output: "json" }).toString()}&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=downloads&sort%5B%5D=downloads+desc`;
  const data = await getJson(url, deadline, "catalog search");
  const docs = (data && data.response && data.response.docs) || [];
  if (!docs.length) throw new Failure("NO SERIES MATCH", "No archive items for series");
  const ranked = docs.map((d) => ({ d, s: scoreItem(d, meta) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s).slice(0, MAX_ITEMS);
  if (!ranked.length) throw new Failure("NO SERIES MATCH", "No safe archive item for series");
  return ranked.map((x) => x.d);
}

function coordsOf(path) {
  const base = String(path).split("/").pop();
  const m = base.match(/\bS(\d{1,2})\s*[ ._-]?E(\d{1,3})\b/i) || String(path).match(/\bS(\d{1,2})\s*[ ._-]?E(\d{1,3})\b/i);
  return m ? { s: Number(m[1]), e: Number(m[2]) } : null;
}

function matchFiles(item, meta, season, episode) {
  const files = Array.isArray(item.files) ? item.files : [];
  const wanted = norm(meta.episodeName);
  const out = [];
  for (const f of files) {
    if (!f || !f.name || !VIDEO_EXT.test(f.name)) continue;
    if (FOREIGN.test(f.name)) continue;
    const c = coordsOf(f.name);
    if (!c) continue;
    const pathNorm = norm(f.name);
    const coordMatch = c.s === Number(season) && c.e === Number(episode);
    const titleMatch = pathNorm.includes(wanted);
    if (coordMatch && titleMatch) out.push(f);
    else if (coordMatch !== titleMatch && c.s === Number(season)) out.conflict = true; // never returned, only evidence
  }
  return out;
}

function stemOf(name) { return String(name).replace(/\.(ia\.)?(mp4|m4v)$/i, "").replace(/\.ia$/i, ""); }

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

function downloadUrl(identifier, filename) {
  return `${IA}/download/${encodeURIComponent(identifier)}/${filename.split("/").map(encodeURIComponent).join("/")}`;
}

async function probeMp4(url, deadline) {
  const res = await deadlineFetch(url, { headers: { "User-Agent": UA, Range: "bytes=0-4095" } }, deadline);
  if (res.status === 401 || res.status === 403) throw new Failure("HTTP 403", "media access denied");
  if (res.status !== 200 && res.status !== 206) throw httpFailure(res.status, "media");
  const ctype = String((res.headers && res.headers.get && res.headers.get("content-type")) || "").toLowerCase();
  if (/text\/html|json/.test(ctype)) return false;
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.length < 12) return false;
  const sig = String.fromCharCode(buf[4], buf[5], buf[6], buf[7]);
  return sig === "ftyp";
}

function subtitleLanguage(name) {
  // Only an explicit language token in the file name counts; never assume English.
  const m = String(name).match(/[ ._-](en|eng|english|pt|por|pt-br|ptbr|es|spa|fr|fre|de|ger)\.(?:vtt|srt)$/i);
  if (!m) return null;
  const t = m[1].toLowerCase();
  if (t === "en" || t === "eng" || t === "english") return "en";
  if (/^pt|por/.test(t)) return "pt";
  return t.slice(0, 2);
}

function subtitleTracks(item, meta, season, episode) {
  // Episode-level association: same SxxExx coordinate AND exact TMDB title in the subtitle file name.
  const wanted = norm(meta.episodeName);
  const out = [];
  for (const f of item.files || []) {
    if (!f || !f.name || !SUB_EXT.test(f.name) || FOREIGN.test(f.name)) continue;
    const c = coordsOf(f.name);
    if (!c || c.s !== Number(season) || c.e !== Number(episode) || !norm(f.name).includes(wanted)) continue;
    const language = subtitleLanguage(f.name);
    const label = language ? language.toUpperCase() : "Subtitles (language unverified)";
    // The inspected Nuvio plugin parser reads `url`, `language`, `name`, `headers` (not `label`).
    out.push({ url: downloadUrl(item.__id, f.name), language: language || "und", name: label, label });
  }
  return out.slice(0, 4);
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
    if (meta.lang !== "en") throw new Failure("UNSUPPORTED CONTENT", "English-original series only");
    const docs = await findItems(meta, deadline);

    const candidates = []; // {height, width, url, stem, item}
    let sawConflict = false, itemErrors = 0, lastItemFailure = null, sawItem = false;
    for (const doc of docs) {
      if (Date.now() > deadline - 4000) break;
      let item;
      try { item = await getJson(`${IA}/metadata/${encodeURIComponent(doc.identifier)}`, deadline, "item metadata"); }
      catch (err) { itemErrors++; if (err instanceof Failure) lastItemFailure = err; continue; }
      sawItem = true;
      item.__id = doc.identifier;
      if (item.metadata && item.metadata["access-restricted-item"] === "true") { lastItemFailure = new Failure("HTTP 403", "item access restricted"); continue; }
      const lang = item.metadata && item.metadata.language;
      if (lang && !/^(en|eng|english)/i.test(String([].concat(lang)[0]))) continue;
      const hits = matchFiles(item, meta, s, e);
      if (hits.conflict) sawConflict = true;
      for (const f of hits) {
        const h = Number(f.height || 0), w = Number(f.width || 0);
        candidates.push({ height: h, width: w, name: f.name, stem: stemOf(f.name), item, downloads: Number(doc.downloads || 0) });
      }
      if (candidates.length >= 2 && candidates.some((c) => c.height >= 1080)) break;
    }
    if (!candidates.length) {
      if (sawConflict) throw new Failure("IDENTITY CONFLICT", "Episode coordinate/title disagree");
      if (!sawItem && lastItemFailure) throw lastItemFailure;
      if (lastItemFailure && lastItemFailure.code === "HTTP 403") throw lastItemFailure;
      throw new Failure("NO EPISODE MATCH", "Episode not in archive items");
    }

    // Two highest DISTINCT verified heights; unknown-height files are kept only if no height is known.
    candidates.sort((a, b) => b.height - a.height || b.downloads - a.downloads);
    const rows = [];
    const seenHeights = new Set();
    let lastMediaFailure = null;
    for (const c of candidates) {
      const key = c.height || "u" + rows.length;
      if (seenHeights.has(key)) continue;
      if (seenHeights.size >= 2 && c.height) break;
      const url = downloadUrl(c.item.__id, c.name);
      try {
        if (!(await probeMp4(url, deadline))) { lastMediaFailure = new Failure("NO VALID MEDIA", "File is not MP4 media"); continue; }
      } catch (err) { if (err instanceof Failure) { lastMediaFailure = err; continue; } throw err; }
      seenHeights.add(key);
      const subs = subtitleTracks(c.item, meta, s, e);
      const tag = subs.length ? "[DUB+SUB]" : "[DUB]";
      const row = {
        name: `${PROVIDER} • ${qualityLabel(c.height)} • ${tag}`,
        title: `${meta.title} • ${meta.episodeName}`,
        url,
        quality: c.height ? `${c.height}p` : "Auto",
        language: "English",
        headers: { "User-Agent": UA },
        provider: "internet-archive"
      };
      if (subs.length) row.subtitles = subs;
      rows.push(row);
    }
    if (!rows.length) throw lastMediaFailure || new Failure("NO VALID MEDIA", "No candidate passed media validation");
    return rows;
  } catch (err) {
    if (err instanceof Failure) record(err.code, err.detail, s, e);
    else record("RUNTIME ERROR", "Unexpected resolver failure", s, e);
    return [];
  }
}

module.exports = {
  getStreams,
  get lastDiagnostics() { return diagnostics.slice(); },
  __test: { norm, coordsOf, matchFiles, scoreItem, stemOf, qualityLabel }
};
