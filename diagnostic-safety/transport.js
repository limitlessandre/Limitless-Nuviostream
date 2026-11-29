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
