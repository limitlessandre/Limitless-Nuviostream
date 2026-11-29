"use strict";

// Limitless Nexus KissKH production wrapper using NAMING_STANDARDS.md.
// The tested standalone resolver is pinned to an immutable Limitless commit.
// No runtime dependency on Eclipsia/Codeberg.
const PROVIDER_NAME = "KissKH";
const BASE_URL = "https://raw.githubusercontent.com/limitlessandre/Limitless-Nuviostream/8e48328bf8b5367cead3a31ee0498cde013376d3/custom/providers/kisskh-standalone-nexus-v1.js";
const safety = (() => { const module={exports:{}};
"use strict";

// No visible diagnostic transport is verified across the supported clients.
// This boundary produces media rows or [], never a URL-bearing failure row.
const FAILURE_DETAILS = Object.freeze({
  'TMDB LOOKUP FAILED':'Required metadata could not be loaded or validated',
  'TMDB EPISODE NOT FOUND':'Requested episode metadata is missing or ambiguous',
  'NO VALID MEDIA':'No candidate passed media validation',
  'PLAYER VERIFICATION FAILED':'Player verification failed',
  'PLAYER LOOKUP FAILED':'Player lookup failed',
  'EPISODE PAGE FAILED':'Matched episode page could not be loaded',
  'NO PLAYER FOUND':'Matched content has no resolved player',
  'EPISODE TITLE MISMATCH':'Episode identity conflicted with metadata',
  'RUNTIME ERROR':'Unexpected resolver failure',
  'EXTRACTION TIMEOUT':'Extraction deadline expired',
  'NO SPECIAL MATCH':'No special with verified title identity was resolved',
  'NO EPISODE MATCH':'No safely identifiable episode was resolved',
  'SERIES LOOKUP FAILED':'Series requests failed',
  'SERIES NOT FOUND':'Completed searches found no matching series',
  'EXTRACTION FAILED':'Resolver returned no playable streams; underlying cause unavailable',
  'HTTP 403':'Resolver module request was forbidden',
  'HTTP 429':'Resolver module request was rate limited',
  'HTTP 503':'Resolver module was unavailable',
  'NETWORK FAILED':'Resolver module request failed',
  'MODULE LOAD FAILED':'Resolver module could not be loaded or initialized'
});
const CANONICAL_CODE = Object.freeze({
  'TMDB LOOKUP FAILED':'METADATA FAILED','TMDB EPISODE NOT FOUND':'METADATA FAILED',
  'PLAYER VERIFICATION FAILED':'PLAYER FAILED','PLAYER LOOKUP FAILED':'PLAYER FAILED',
  'EPISODE PAGE FAILED':'EXTRACTION FAILED','NO PLAYER FOUND':'PLAYER FAILED',
  'EPISODE TITLE MISMATCH':'IDENTITY CONFLICT','EXTRACTION TIMEOUT':'TIMEOUT',
  'NO SPECIAL MATCH':'NO EPISODE MATCH','SERIES LOOKUP FAILED':'EXTRACTION FAILED',
  'SERIES NOT FOUND':'NO SERIES MATCH'
});

function isDiagnostic(row) {
  return !!row && (/^(?:DIAG|DEBUG|DIAGNOSTIC)$/i.test(String(row.quality || '').trim()) ||
    /(?:^|[•|])\s*(?:DIAG|INFO)(?:\s|[•|]|$)/i.test(String(row.name || '')));
}

function position(type,season,episode) {
  const number = value => Number.isInteger(+value) && +value >= 0 && +value <= 999999 ? String(+value) : '?';
  return String(type).toLowerCase() === 'movie' ? 'Movie' : 'S'+number(season)+'E'+number(episode);
}

function report(provider, code, type, season, episode, logger) {
  // Allowlist only: never copy upstream text, URLs, input IDs, errors or headers.
  const stage = Object.prototype.hasOwnProperty.call(FAILURE_DETAILS,code) ? code : 'EXTRACTION FAILED';
  const where = position(type,season,episode);
  const evidence = Object.freeze({provider,code:CANONICAL_CODE[stage] || stage,stage,position:where,
    name:provider+' • DIAG '+stage+' • '+where,
    detail:FAILURE_DETAILS[stage],visibleDiagnostic:false});
  try { if (typeof logger === 'function') logger(evidence); } catch (_) { /* Logging must never break extraction. */ }
  return evidence;
}

function finalize(provider, rows, type, season, episode, logger, observedCode) {
  const list = Array.isArray(rows) ? rows.filter(Boolean) : [];
  const media = list.filter(row => !isDiagnostic(row));
  // Do not clone, relabel, rank or probe legitimate results here.
  if (media.length) return media;
  let code = observedCode;
  if (!code && provider === 'WCO') {
    const diag = list.find(isDiagnostic);
    const match = String(diag && diag.name || '').match(/^WCO • DIAG ([A-Z0-9 ]+) •/);
    if (match && Object.prototype.hasOwnProperty.call(FAILURE_DETAILS,match[1])) code = match[1];
  }
  report(provider,code || 'EXTRACTION FAILED',type,season,episode,logger);
  return [];
}

function wrapProvider(base, provider, logger) {
  return {...base, async getStreams(inputId, mediaType='tv', season=1, episode=1) {
    let rows;
    try { rows = await base.getStreams(inputId,mediaType,season,episode); }
    catch (_) { report(provider,'RUNTIME ERROR',mediaType,season,episode,logger); return []; }
    return finalize(provider,rows,mediaType,season,episode,logger);
  }};
}

module.exports = {isDiagnostic,report,finalize,wrapProvider};

return module.exports; })();
const diagnosticLog = evidence => { if (typeof console !== "undefined" && console.warn) console.warn(evidence.name+" • "+evidence.detail); };
let cached = null;

function clean(v) { return String(v == null ? "" : v).trim(); }

async function loadBase(failure) {
  if (cached && typeof cached.getStreams === "function") return cached;
  let loaded=false;
  try {
    const response = await fetch(BASE_URL, { skipSizeCheck: true });
    if (!response || !response.ok) {
      const status=Number(response && response.status);
      failure.code=[403,429,503].includes(status) ? 'HTTP '+status : 'MODULE LOAD FAILED';
      return null;
    }
    loaded=true;
    const source = String(await response.text() || "");
    if (!source) { failure.code='MODULE LOAD FAILED'; return null; }
    const mod = { exports: {} };
    const factory = new Function("module", "exports", "require", "getStreams", source + "\n;return { moduleExports: module.exports, localGetStreams: (typeof getStreams === 'function' ? getStreams : null) }; ");
    const captured = factory(mod, mod.exports, function(name) { throw new Error("Unsupported nested require: " + name); });
    const exported = captured && captured.moduleExports && typeof captured.moduleExports.getStreams === "function"
      ? captured.moduleExports
      : (captured && typeof captured.localGetStreams === "function" ? { getStreams: captured.localGetStreams } : mod.exports);
    if (!exported || typeof exported.getStreams !== 'function') { failure.code='MODULE LOAD FAILED'; return null; }
    cached = exported;
    return cached;
  } catch (_) { failure.code=loaded?'MODULE LOAD FAILED':'NETWORK FAILED'; return null; }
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

function isJapanese(row) {
  return /^(?:ja|jpn|japanese)$/i.test(clean(row && (row.audioLanguage || row.language || row.lang)));
}

function classification(row) {
  const text = [row && row.name, row && row.audio, row && row.audioType, row && row.audioLanguage, row && row.language, row && row.lang]
    .filter(Boolean).join(" ").toLowerCase();
  const dual = hasMultipleAudio(row) || /dual\s*audio|\[dual\]|\bdual\b/.test(text);
  const selectable = hasSelectableSubs(row);
  const dub = /\[dub(?:\+sub)?\]|english\s*dub|\bdubbed\b|\bdub\b/.test(text);
  const explicitHsub = /\[hsub\]|hard[\s-]*subs?|hardsub/.test(text);
  if (dual) return "[DUAL]";
  if (selectable) return dub ? "[DUB+SUB]" : "[SUB]";
  if (dub) return "[DUB]";
  if (explicitHsub) return "[HSUB]";
  if (isJapanese(row)) return "[HSUB]";
  return "[UNK]";
}

function sourceDisambiguator(row) {
  const text = clean(row && row.name);
  if (/\bThirdParty\b/i.test(text)) return "ThirdParty";
  if (/\bFallback\b/i.test(text)) return "Fallback";
  const m = text.match(/\bmirror\s*(\d+)\b/i);
  return m ? `Mirror ${m[1]}` : "";
}

function normalizeRow(row) {
  if (!row || typeof row !== "object") return row;
  if (String(row.quality || "").toUpperCase() === "DIAG" || /\bDIAG\b/i.test(String(row.name || ""))) return { ...row, provider: PROVIDER_NAME };
  const height = qualityNumber(row);
  if (!row.url && !height) return row;
  const extra = sourceDisambiguator(row);
  return { ...row, name: `${PROVIDER_NAME} • ${qualityLabel(height)} • ${classification(row)}${extra ? ` • ${extra}` : ""}`, provider: PROVIDER_NAME };
}

async function getStreams(inputId, mediaType = "tv", season = 1, episode = 1) {
  const failure={};
  const base=await loadBase(failure);
  if (!base) return safety.finalize(PROVIDER_NAME,[],mediaType,season,episode,diagnosticLog,failure.code);
  try {
    const rows=await base.getStreams(inputId,mediaType,season,episode);
    const normalized=Array.isArray(rows)?rows.filter(Boolean).map(normalizeRow):[];
    return safety.finalize(PROVIDER_NAME,normalized,mediaType,season,episode,diagnosticLog);
  } catch (_) {
    safety.report(PROVIDER_NAME,'RUNTIME ERROR',mediaType,season,episode,diagnosticLog);
    return [];
  }
}

if (typeof module !== "undefined" && module.exports) module.exports = { getStreams };
else globalThis.getStreams = getStreams;
