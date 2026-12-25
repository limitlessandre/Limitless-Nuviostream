"use strict";

// Tubi Nexus presentation wrapper using NAMING_STANDARDS.md.
// Tubi extraction, anonymous auth, anime matching, diagnostics, and Power Rangers
// mapping remain in tubi-production-v3. This file only normalizes stream labels.
const PROVIDER_NAME = "Tubi";
const BASE_URL = "https://raw.githubusercontent.com/limitlessandre/Limitless-Nuviostream/refs/heads/Limitless-nexus/custom/providers/tubi-production-v3.js";
let cached = null;

async function loadBase() {
  if (cached && typeof cached.getStreams === "function") return cached;
  try {
    const response = await fetch(BASE_URL, { skipSizeCheck: true });
    if (!response || !response.ok) return null;
    const source = String(await response.text() || "");
    if (!source || !source.includes("module.exports")) return null;
    const mod = { exports: {} };
    const factory = new Function("module", "exports", "require", source + "\n;return module.exports;");
    const exported = factory(mod, mod.exports, function(name) { throw new Error("Unsupported nested require: " + name); }) || mod.exports;
    if (!exported || typeof exported.getStreams !== "function") return null;
    cached = exported;
    return cached;
  } catch (_) { return null; }
}

function qualityNumber(row) {
  const text = `${row && row.quality || ""} ${row && row.name || ""}`;
  if (/\b8k\b/i.test(text)) return 4320;
  if (/\b4k\b/i.test(text)) return 2160;
  const m = text.match(/\b(4320|2160|1440|1080|720|576|540|480|360|240)p?\b/i);
  return m ? Number(m[1]) : 0;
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

function subtitleTrack(track) {
  if (!track) return false;
  if (typeof track === "string") return !!track.trim();
  const kind = String(track.kind || track.type || "").toLowerCase();
  if (kind && !/(sub|caption|text|vtt|srt)/.test(kind)) return false;
  return !!(track.url || track.file || track.src || track.uri);
}

function hasSelectableSubs(row) {
  return [row && row.subtitles, row && row.subtitleTracks, row && row.captions, row && row.tracks]
    .some(group => Array.isArray(group) && group.some(subtitleTrack));
}

function hasMultipleAudio(row) {
  if ([row && row.audioTracks, row && row.audios].some(group => Array.isArray(group) && group.filter(Boolean).length > 1)) return true;
  const tracks = Array.isArray(row && row.tracks) ? row.tracks : [];
  return tracks.filter(track => track && typeof track === "object" && /audio/i.test(String(track.kind || track.type || ""))).length > 1;
}

function classification(row) {
  const text = [row && row.name, row && row.audio, row && row.audioType, row && row.audioLanguage, row && row.language, row && row.lang]
    .filter(Boolean).join(" ").toLowerCase();
  const dual = hasMultipleAudio(row) || /dual\s*audio|\[dual\]|\bdual\b/.test(text);
  const selectable = hasSelectableSubs(row);
  const dub = /\[dub(?:\+sub)?\]|english\s*dub|\bdubbed\b|\bdub\b/.test(text);
  const hsub = /\[hsub\]|hard[\s-]*subs?|hardsub/.test(text);
  if (dual) return "[DUAL]";
  if (selectable) return dub ? "[DUB+SUB]" : "[SUB]";
  if (dub) return "[DUB]";
  if (hsub) return "[HSUB]";
  return "[UNK]";
}

function mirrorLabel(row) {
  const m = String(row && row.name || "").match(/\bmirror\s*(\d+)\b/i);
  return m ? `Mirror ${m[1]}` : "";
}

function normalizeRow(row) {
  if (!row || typeof row !== "object") return row;
  if (String(row.quality || "").toUpperCase() === "DIAG" || /\bDIAG\b/i.test(String(row.name || ""))) return row;
  const height = qualityNumber(row);
  if (!row.url && !height) return row;
  const mirror = mirrorLabel(row);
  return { ...row, name: `${PROVIDER_NAME} • ${qualityLabel(height)} • ${classification(row)}${mirror ? ` • ${mirror}` : ""}` };
}

// Tubi's extractor assumes English. The playlist is the evidence: use its declared
// audio tracks, and drop the assumption where a sibling rendition disproves it.
async function playlistAudio(row) {
  if (!row || !/\.m3u8(?:$|\?)/i.test(String(row.url || ""))) return [];
  let timer;
  const work = (async function() {
    const response = await fetch(row.url, { headers: row.headers || {}, skipSizeCheck: true });
    if (!response || !response.ok) return [];
    const lines = String(await response.text() || "").match(/#EXT-X-MEDIA:[^\r\n]*TYPE=AUDIO[^\r\n]*/g) || [];
    return [...new Set(lines.map(line => (line.match(/[:,]NAME="([^"]+)"/) || [])[1]).filter(Boolean))];
  })().catch(() => []);
  if (typeof setTimeout !== "function") return work;
  try { return await Promise.race([work, new Promise(resolve => { timer = setTimeout(() => resolve([]), 3000); })]); }
  finally { clearTimeout(timer); }
}

// Renditions of one asset share their directory; only the file name differs.
function assetKey(row) {
  return (String(row && row.url || "").match(/^https?:\/\/[^/]+\/([^/?]+)\//) || [])[1] || "";
}

// Last-resort evidence for a playlist that declares no audio: an English-original
// work. Anything else, including a failed lookup, stays Unknown.
async function englishOriginal(inputId, mediaType) {
  const key = "1c29a5198ee1854bd5eb45dbe8d17d92";
  const type = String(mediaType || "tv").toLowerCase() === "movie" ? "movie" : "tv";
  const id = String(inputId || "").replace(/^(?:tmdb|imdb):/i, "");
  let timer;
  const work = (async function() {
    const url = /^tt\d+$/i.test(id)
      ? `https://api.themoviedb.org/3/find/${id}?api_key=${key}&external_source=imdb_id`
      : `https://api.themoviedb.org/3/${type}/${encodeURIComponent(id)}?api_key=${key}`;
    const response = await fetch(url, { skipSizeCheck: true });
    if (!response || !response.ok) return false;
    let data = JSON.parse(String(await response.text() || "{}"));
    if (/^tt\d+$/i.test(id)) data = (data[type + "_results"] || [])[0];
    return !!data && data.original_language === "en";
  })().catch(() => false);
  if (typeof setTimeout !== "function") return work;
  try { return await Promise.race([work, new Promise(resolve => { timer = setTimeout(() => resolve(false), 3000); })]); }
  finally { clearTimeout(timer); }
}

async function applyAudioEvidence(rows, inputId, mediaType) {
  const tracks = await Promise.all(rows.map(playlistAudio));
  const foreign = new Set(rows.filter((row, i) => tracks[i].length && !tracks[i].some(name => /english/i.test(name))).map(assetKey).filter(Boolean));
  const unproven = rows.some((row, i) => !tracks[i].length && row && row.language === "English");
  const english = unproven && await englishOriginal(inputId, mediaType);
  return rows.map((row, i) => {
    if (tracks[i].length > 1) return { ...row, language: tracks[i].join(", "), audioTracks: tracks[i] };
    if (tracks[i].length === 1) return { ...row, language: tracks[i][0] };
    if (!row || row.language !== "English") return row;
    return english && !foreign.has(assetKey(row)) ? row : { ...row, language: "Unknown" };
  });
}

async function getStreams(inputId, mediaType, season, episode) {
  const base = await loadBase();
  if (!base) return [];
  try {
    const rows = await base.getStreams(inputId, mediaType, season, episode);
    return Array.isArray(rows) ? (await applyAudioEvidence(rows, inputId, mediaType)).map(normalizeRow) : [];
  } catch (_) { return []; }
}

if (typeof module !== "undefined" && module.exports) module.exports = { getStreams };
else globalThis.getStreams = getStreams;
