"use strict";

// AniKoto Resurrection Test v0.2.0
// Nexus-only direct rebuild. No localhost relay and no legacy AniKoto resolver chain.
// Current flow: anime identity -> VRF search -> episode/server APIs -> embed resolver
// -> MegaPlay AES/HMAC or Mewcdn/direct HLS.

const PROVIDER_NAME = "AniKoto Resurrection Test";
const DOMAINS = ["anikototv.to","anikoto.bz","anikoto.cz","anikoto.me","anikoto.net","anikototv.se"];
const IDENTITY_URL = "https://raw.githubusercontent.com/limitlessandre/Limitless-Nuviostream/refs/heads/Limitless-nexus/custom/providers/anime-identity.js";
// Shared season-specific AniList matching, so both providers apply one rule.
const SEASON_URL = "https://raw.githubusercontent.com/limitlessandre/Limitless-Nuviostream/refs/heads/Limitless-nexus/custom/providers/reanime-season-aware-v1.js";
const TMDB_API_KEY = "1c29a5198ee1854bd5eb45dbe8d17d92";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36";
const DIAG_URL = "https://anikototv.to/AnikotoTheme/assets/images/favicon.png";
let identityCache = null;
let preferredBase = "";

function normalize(value) {
  return String(value || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ").trim();
}

function cleanText(value) {
  return String(value || "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'").replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ").trim();
}

function attr(tag, name) {
  const re = new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i");
  const m = String(tag || "").match(re);
  return m ? String(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3] || "") : "";
}

function validHttps(value) {
  try {
    const u = new URL(String(value || "").trim());
    if (u.protocol !== "https:" || u.username || u.password) return null;
    return u;
  } catch (_) { return null; }
}

async function boundedFetch(url, options, timeoutMs) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  let timer;
  try {
    const work = Promise.resolve().then(function() {
      return fetch(url, Object.assign({}, options || {}, controller ? {signal:controller.signal} : {}, {skipSizeCheck:true, redirect:"follow"}));
    });
    if (typeof setTimeout !== "function") return await work;
    const timeout = new Promise(function(resolve) {
      timer = setTimeout(function() { try { if (controller) controller.abort(); } catch (_) {} resolve(null); }, timeoutMs || 4500);
    });
    return await Promise.race([work, timeout]);
  } catch (_) {
    return null;
  } finally {
    if (timer && typeof clearTimeout === "function") clearTimeout(timer);
  }
}

async function requestText(url, options, timeoutMs) {
  const opts = options || {};
  const response = await boundedFetch(url, Object.assign({}, opts, {
    headers:Object.assign({"User-Agent":UA,"Accept-Language":"en-US,en;q=0.9"}, opts.headers || {})
  }), timeoutMs || 4500);
  if (!response || !response.ok) return "";
  try { return String(await response.text() || ""); } catch (_) { return ""; }
}

async function requestJson(url, options, timeoutMs) {
  const text = await requestText(url, options, timeoutMs);
  if (!text) return null;
  try { return JSON.parse(text); } catch (_) { return null; }
}

async function loadIdentity() {
  if (identityCache && typeof identityCache.resolveAnimeIdentity === "function") return identityCache;
  const source = await requestText(IDENTITY_URL, {headers:{Accept:"text/plain,*/*"}}, 4500);
  if (!source) return null;
  try {
    const mod = {exports:{}};
    const exported = new Function("module","exports","require", source + "\n;return module.exports;")(
      mod, mod.exports, function(name) { throw new Error("Unsupported nested require: " + name); }
    ) || mod.exports;
    if (!exported || typeof exported.resolveAnimeIdentity !== "function") return null;
    identityCache = exported;
    return exported;
  } catch (_) { return null; }
}

function bytesToBase64Url(bytes, keepPadding) {
  try {
    let raw = "";
    for (let i = 0; i < bytes.length; i += 4096) {
      raw += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, Math.min(bytes.length, i + 4096))));
    }
    if (typeof btoa !== "function") return "";
    const text = btoa(raw).replace(/\+/g,"-").replace(/\//g,"_");
    return keepPadding ? text : text.replace(/=+$/g,"");
  } catch (_) { return ""; }
}

function base64UrlToBytes(value) {
  try {
    const base = String(value || "").replace(/-/g,"+").replace(/_/g,"/");
    const padded = base + "=".repeat((4 - base.length % 4) % 4);
    if (typeof atob !== "function") return null;
    const raw = atob(padded), out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  } catch (_) { return null; }
}

function rc4Base64Url(input, key) {
  const enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
  if (!enc) return "";
  const data = enc.encode(String(input || "")), keyBytes = enc.encode(String(key || ""));
  if (!keyBytes.length) return "";
  const s = new Uint8Array(256);
  for (let i = 0; i < 256; i++) s[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + keyBytes[i % keyBytes.length]) & 255;
    const t = s[i]; s[i] = s[j]; s[j] = t;
  }
  const out = new Uint8Array(data.length);
  let i = 0; j = 0;
  for (let n = 0; n < data.length; n++) {
    i = (i + 1) & 255; j = (j + s[i]) & 255;
    const t = s[i]; s[i] = s[j]; s[j] = t;
    out[n] = data[n] ^ s[(s[i] + s[j]) & 255];
  }
  return bytesToBase64Url(out, true);
}

function exchange(input, from, to) {
  return String(input || "").split("").map(function(c) {
    const i = from.indexOf(c);
    return i < 0 ? c : to.charAt(i);
  }).join("");
}

function vrfEncrypt(input) {
  try {
    let value = String(input || "");
    value = exchange(value, "AP6GeR8H0lwUz1", "UAz8Gwl10P6ReH");
    value = rc4Base64Url(value, "ItFKjuWokn4ZpB");
    value = rc4Base64Url(value, "fOyt97QWFB3");
    value = exchange(value, "1majSlPQd2M5", "da1l2jSmP5QM");
    value = exchange(value, "CPYvHj09Au3", "0jHA9CPYu3v");
    value = value.split("").reverse().join("");
    value = rc4Base64Url(value, "736y1uTJpBLUX");
    const enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
    if (!enc) return "";
    return encodeURIComponent(bytesToBase64Url(enc.encode(value), true));
  } catch (_) { return ""; }
}

async function firstWorkingSite(path, headers) {
  const order = preferredBase ? [preferredBase].concat(DOMAINS.map(function(x){return "https://" + x;}).filter(function(x){return x !== preferredBase;}))
    : DOMAINS.map(function(x){return "https://" + x;});
  return await new Promise(function(resolve) {
    let pending = order.length, settled = false;
    order.forEach(function(base) {
      requestText(base + path, {headers:headers || {}}, 3500).then(function(body) {
        if (!settled && body) {
          settled = true; preferredBase = base; resolve({base:base, body:body});
        }
        pending--;
        if (!settled && pending <= 0) resolve(null);
      }).catch(function() {
        pending--;
        if (!settled && pending <= 0) resolve(null);
      });
    });
  });
}

async function siteText(base, path, headers, timeoutMs) {
  const body = await requestText(base + path, {headers:headers || {}}, timeoutMs || 4500);
  return body;
}

async function seasonIdentity(inputId, season, identity) {
  const source = await requestText(SEASON_URL, {headers:{Accept:"text/plain,*/*"}}, 4500);
  if (!source) return null;
  const mod = {exports:{}};
  new Function("module","exports","require", source)(mod, mod.exports, function(name) { throw new Error("Unsupported nested require: " + name); });
  if (typeof mod.exports.resolveSeasonTarget !== "function") return null;
  const target = await mod.exports.resolveSeasonTarget(inputId, season, identity);
  if (!target || !target.aliases || !target.aliases.length) return null;
  // Only the season's own titles may be searched: parent-show aliases match season 1.
  return Object.assign({}, identity, {malId:target.malId, year:target.seasonYear, title:target.title, originalTitle:"", animeAliases:target.aliases, aliases:[], fallbackAliases:[]});
}

function qualityLabel(height) {
  if (height >= 4320) return "2x4K 8K " + height + "p";
  if (height >= 2160) return "4K " + height + "p";
  if (height >= 1440) return "Enhanced QHD " + height + "p";
  if (height >= 1080) return "FHD " + height + "p";
  if (height >= 720) return "HD " + height + "p";
  if (height >= 540) return "HD-Low " + height + "p";
  if (height >= 480) return "SD " + height + "p";
  if (height >= 360) return "SD-Low " + height + "p";
  if (height > 0) return "SD-Very Low " + height + "p";
  return "Unknown Auto";
}

// Reads the playlist with the row's own playback headers. Returns null when the
// host does not serve a playlist, otherwise the best advertised height (0 = none).
async function probePlaylist(row) {
  if (row.type !== "m3u8") return null;
  const text = await requestText(row.url, {headers:row.headers || {}}, 3000);
  if (!/^\s*#EXTM3U/.test(text)) return null;
  let height = 0;
  for (const m of text.matchAll(/RESOLUTION=\d+x(\d+)/g)) height = Math.max(height, Number(m[1]));
  return {height:height};
}

async function verifyRow(row) {
  const probe = await probePlaylist(row);
  if (!probe) return row;
  const height = probe.height;
  return Object.assign({}, row, {
    name:row.name.replace("Unknown Auto", qualityLabel(height)),
    quality:height ? height + "p" : "Auto",
    verified:true,
    height:height
  });
}

// Drop rows whose host refused the playlist only when another row is verified,
// then order English dub first and higher resolution first.
function finalRows(rows) {
  const seen = new Set();
  const unique = rows.filter(function(r){ if (seen.has(r.url)) return false; seen.add(r.url); return true; });
  const verified = unique.filter(function(r){ return r.verified; });
  return (verified.length ? verified : unique)
    .sort(function(a,b){
      return Number(b.language === "English") - Number(a.language === "English") || (b.height || 0) - (a.height || 0);
    })
    // A server name is shown only when it separates otherwise identical cards.
    .map(function(r, _, all){
      const out = Object.assign({}, r); delete out.verified; delete out.height;
      const card = out.name.split(" • ").slice(0,3).join(" • ");
      if (all.filter(function(o){ return o.name.indexOf(card + " • ") === 0; }).length === 1) out.name = card;
      return out;
    });
}

function titleYear(value) {
  const match = String(value || "").match(/\(((?:19|20)\d\d)\)\s*$/);
  return match ? Number(match[1]) : 0;
}

// "4th Season", "Season 4" and a trailing "4" name the same season. The number is kept.
function titleKey(value) {
  const key = normalize(String(value || "").replace(/\((?:19|20)\d\d\)\s*$/, ""));
  // A non-Latin title that reduces to a bare number identifies nothing.
  if (!/[a-z]/.test(key) && /[^\x00-\x7f]/.test(String(value || ""))) return "";
  return key
    .replace(/ tv$/, "")
    .replace(/\b(\d+)(?:st|nd|rd|th) season\b/g, "$1")
    .replace(/\bseason (\d+)\b/g, "$1");
}

function aliases(identity) {
  const values = [].concat(identity && identity.animeAliases || [])
    .concat(identity && identity.aliases || [])
    .concat(identity && identity.fallbackAliases || [])
    .concat([identity && identity.title, identity && identity.originalTitle]);
  const out = [], seen = new Set();
  for (const value of values) {
    const text = String(value || "").trim();
    if (!text) continue;
    const key = normalize(text);
    if (!key || seen.has(key)) continue;
    seen.add(key); out.push(text);
  }
  return out.slice(0,12);
}

function searchRows(html) {
  const out = [], re = /<a\b([^>]*class=["'][^"']*\bname\b[^"']*["'][^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(String(html || ""))) && out.length < 80) {
    const attrs = m[1], href = attr(attrs,"href");
    if (!/\/watch\//i.test(href)) continue;
    const text = cleanText(m[2]), en = attr(attrs,"data-en"), jp = attr(attrs,"data-jp");
    out.push({href:href, title:en || text, english:en, japanese:jp, text:text});
  }
  return out;
}

function sourcePath(href) {
  const m = String(href || "").match(/(?:https?:\/\/[^/]+)?(\/watch\/[^?#]+)/i);
  return m ? m[1].replace(/\/$/,"").replace(/\/ep-\d+(?:\.\d+)?$/,"") : "";
}

function parseAnimeId(html) {
  const tag = (String(html || "").match(/<[^>]*\bid=["']watch-main["'][^>]*>/i) || [])[0] || "";
  return attr(tag,"data-id") || attr(tag,"data-tip") || "";
}

function parseEpisode(html, wanted) {
  const anchors = String(html || "").match(/<a\b[^>]*>/gi) || [];
  for (const tag of anchors) {
    if (Number(attr(tag,"data-num")) !== Number(wanted)) continue;
    return {
      ids:attr(tag,"data-ids"),
      mal:attr(tag,"data-mal"),
      slug:attr(tag,"data-slug"),
      timestamp:attr(tag,"data-timestamp")
    };
  }
  return null;
}

function parseServers(html) {
  const out = [], text = String(html || "");
  const groupRe = /data-type\s*=\s*["']([^"']+)["']([\s\S]*?)(?=data-type\s*=|$)/gi;
  let group;
  while ((group = groupRe.exec(text))) {
    const type = String(group[1] || "").toLowerCase();
    const liRe = /<li\b([^>]*)>([\s\S]*?)<\/li>/gi;
    let li;
    while ((li = liRe.exec(group[2]))) {
      if (/download-icon/i.test(attr(li[1],"class"))) continue;
      const id = attr(li[1],"data-link-id") || attr(li[1],"data-id");
      if (!id) continue;
      out.push({id:id, name:cleanText(li[2]) || "Server", type:type});
    }
  }
  return out.slice(0,8);
}

function isTcdn(value) {
  try { return String(new URL(String(value || "")).searchParams.get("s") || "").toLowerCase() === "tcdn"; }
  catch (_) { return /[?&]s=tcdn(?:[&#]|$)/i.test(String(value || "")); }
}

function isDirect(value) {
  return /^https:\/\//i.test(String(value || "")) && /\.(?:m3u8|mp4)(?:$|[?#])/i.test(String(value || "")) && !/\/stream\//i.test(String(value || ""));
}

async function decryptEnc(token) {
  try {
    if (!globalThis.crypto || !crypto.subtle) return "";
    const cipher = base64UrlToBytes(token);
    if (!cipher || !cipher.length || cipher.length % 16) return "";
    const keyBytes = new Uint8Array(32), enc = new TextEncoder();
    keyBytes.set(enc.encode("i?LMTAx0Q6,:}50U").subarray(0,32));
    const iv = enc.encode("W0;27ToaUpl_P%'c");
    const key = await crypto.subtle.importKey("raw", keyBytes, {name:"AES-CBC"}, false, ["decrypt"]);
    const plain = new Uint8Array(await crypto.subtle.decrypt({name:"AES-CBC",iv:iv}, key, cipher));
    const text = new TextDecoder().decode(plain);
    const obj = JSON.parse(text);
    return String(obj && obj.file || "");
  } catch (_) { return ""; }
}

async function signMedia(value) {
  try {
    const u = new URL(String(value || ""));
    if (u.searchParams.get("token")) return u.href;
    const m = u.pathname.match(/\/([a-f0-9]{32})\/([a-f0-9]{32})\//i);
    if (!m) return u.href;
    if (!globalThis.crypto || !crypto.subtle) return "";
    const payload = String(Math.floor(Date.now()/1000) + 90) + "|" + m[1].toLowerCase() + "/" + m[2].toLowerCase();
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode("MpCdnT0k3n!9f2K#xQ7vL5mR8wN1pY4s"), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
    const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payload)));
    const token = bytesToBase64Url(enc.encode(payload), false) + "." + bytesToBase64Url(sig, false);
    if (!token || token === ".") return "";
    u.searchParams.set("token", token);
    return u.href;
  } catch (_) { return ""; }
}

function subtitleLanguage(label) {
  const text = String(label || "").toLowerCase();
  if (/english|^eng?$/.test(text)) return "en";
  if (/japanese|jpn/.test(text)) return "ja";
  if (/spanish|spa/.test(text)) return "es";
  if (/portuguese|por/.test(text)) return "pt";
  if (/french|fra/.test(text)) return "fr";
  return "und";
}

function subtitleRows(payload) {
  const out = [], seen = new Set();
  for (const track of Array.isArray(payload && payload.tracks) ? payload.tracks : []) {
    if (track && track.kind && !/^(captions|subtitles)$/i.test(String(track.kind))) continue;
    const u = validHttps(track && (track.file || track.url));
    if (!u || seen.has(u.href)) continue;
    seen.add(u.href);
    out.push({id:String(track.label || "Subtitle"), name:String(track.label || "Subtitle"), language:subtitleLanguage(track.label), url:u.href});
  }
  return out;
}

async function resolveMegaPlay(embedUrl, siteBase) {
  if (isTcdn(embedUrl)) return null;
  const embed = validHttps(embedUrl);
  if (!embed) return null;
  const page = await requestText(embed.href, {headers:{Referer:siteBase + "/","X-Requested-With":"XMLHttpRequest",Accept:"text/html,application/xhtml+xml,*/*;q=0.8"}}, 4500);
  if (!page) return null;
  const mediaId = (page.match(/data-id=["']([^"']+)["']/i) || page.match(/File\s+(\d+)/i) || [])[1];
  if (!mediaId) return null;
  const origin = embed.origin, api = new URL(origin + "/stream/getSources");
  api.searchParams.set("id", mediaId);
  const server = embed.searchParams.get("s");
  if (server) api.searchParams.set("s", server);
  const payload = await requestJson(api.href, {headers:{Referer:embed.href,"X-Requested-With":"XMLHttpRequest",Accept:"application/json,*/*"}}, 4500);
  if (!payload) return null;
  let media = "";
  let decrypted = false;
  if (typeof payload.enc === "string" && payload.enc) {
    media = await decryptEnc(payload.enc);
    decrypted = !!media;
  }
  if (!media) {
    const sources = payload.sources;
    if (typeof sources === "string") media = sources;
    else if (Array.isArray(sources) && sources[0]) media = String(sources[0].file || sources[0].url || sources[0]);
    else if (sources && typeof sources === "object") media = String(sources.file || sources.url || "");
  }
  if (!validHttps(media) || isTcdn(media)) return null;
  if (decrypted && !/[?&]token=/i.test(media)) media = await signMedia(media);
  const mediaUrl = validHttps(media);
  if (!mediaUrl) return null;
  return {url:mediaUrl.href, headers:{Referer:origin + "/",Origin:origin,"User-Agent":UA}, subtitles:subtitleRows(payload)};
}

async function resolveMewcdn(embedUrl, siteBase) {
  const embed = validHttps(embedUrl);
  if (!embed) return null;
  const fragment = String(embed.hash || "").replace(/^#/,"").split("#")[0];
  if (!fragment) return null;
  let media = "";
  try {
    const bytes = base64UrlToBytes(fragment);
    if (!bytes) return null;
    media = new TextDecoder().decode(bytes).trim();
  } catch (_) { return null; }
  if (!validHttps(media)) return null;
  const page = await requestText(embed.href, {headers:{Referer:siteBase + "/"}}, 4000);
  const hostMap = (String(page || "").match(/var\s+HOST_MAP\s*=\s*\{([^}]+)\}/) || [])[1] || "";
  for (const m of hostMap.matchAll(/['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g)) {
    if (media.includes(m[1])) { media = media.replace(m[1],m[2]); break; }
  }
  const final = validHttps(media);
  return final ? {url:final.href, headers:{Referer:"https://mewcdn.online/",Origin:"https://mewcdn.online","User-Agent":UA}, subtitles:[]} : null;
}

async function resolveEmbed(embedUrl, siteBase, referer) {
  const url = String(embedUrl || "").trim();
  if (!url || isTcdn(url)) return null;
  if (isDirect(url)) return {url:url,headers:{Referer:referer || siteBase + "/",Origin:siteBase,"User-Agent":UA},subtitles:[]};
  if (/mewcdn\.online\/player\/plyr\.php/i.test(url)) return await resolveMewcdn(url, siteBase);
  const mega = await resolveMegaPlay(url, siteBase);
  if (mega) return mega;
  const u = validHttps(url);
  if (!u) return null;
  const page = await requestText(u.href,{headers:{Referer:siteBase + "/"}},3500);
  const direct = (String(page || "").match(/https:\/\/[^"'\s<>]+\.m3u8[^"'\s<>]*/i) || [])[0];
  return direct ? {url:direct.replace(/\\\//g,"/"),headers:{Referer:u.origin + "/",Origin:u.origin,"User-Agent":UA},subtitles:[]} : null;
}

function rowFor(identity, season, requestedEpisode, server, resolved) {
  const subs = Array.isArray(resolved.subtitles) ? resolved.subtitles : [];
  let tag = "[UNK]";
  if (/dub/i.test(server.type)) tag = subs.length ? "[DUB+SUB]" : "[DUB]";
  else if (subs.length) tag = "[SUB]";
  else if (/h-?sub/i.test(server.type)) tag = "[HSUB]";
  const show = String(identity.title || (identity.animeAliases && identity.animeAliases[0]) || "Anime");
  const ep = "S" + String(Number(season || 1)).padStart(2,"0") + "E" + String(Number(requestedEpisode || 1)).padStart(2,"0");
  return {
    name:PROVIDER_NAME + " • Unknown Auto • " + tag + " • " + server.name,
    title:show + " • " + ep,
    url:resolved.url,
    quality:"Auto",
    language:/dub/i.test(server.type) ? "English" : "Japanese",
    provider:PROVIDER_NAME,
    type:/\.mp4(?:$|[?#])/i.test(resolved.url) ? "mp4" : "m3u8",
    headers:resolved.headers,
    subtitles:subs
  };
}

// TMDB's alternative titles for a show include later seasons' arc names, so only
// the anime database's own titles and TMDB's primary titles may claim a match.
function seriesNames(identity) {
  return aliases({
    animeAliases:[identity.title].concat(identity.animeAliases || []),
    title:identity.originalTitle
  });
}

// Every exact-title entry is a candidate; the episode's MAL id decides between them.
async function findSeries(identity) {
  const names = seriesNames(identity);
  const found = [], seen = new Set();
  let base = "";
  for (const term of names.slice(0,3)) {
    const path = "/filter?keyword=" + encodeURIComponent(term) + "&vrf=" + vrfEncrypt(term);
    const first = preferredBase
      ? {base:preferredBase,body:await siteText(preferredBase,path,{Referer:preferredBase + "/"},4000)}
      : await firstWorkingSite(path,{Referer:"https://anikototv.to/"});
    if (!first || !first.body) continue;
    base = first.base;
    const rows = searchRows(first.body);
    for (const name of names) {
      const key = titleKey(name);
      if (!key) continue;
      for (const row of rows) {
        const titles = [row.title,row.english,row.japanese,row.text];
        const seriesPath = sourcePath(row.href);
        if (!seriesPath || seen.has(seriesPath) || !titles.map(titleKey).includes(key)) continue;
        seen.add(seriesPath);
        const year = titles.map(titleYear).find(Boolean) || 0;
        if (year && Number(identity.year) && Math.abs(year - Number(identity.year)) > 1) continue;
        found.push(seriesPath);
      }
    }
  }
  return found.length ? {base:base, paths:found.slice(0,4)} : null;
}

// Returns the episode of one candidate entry, or the stage at which it failed.
async function openEpisode(base, path, number) {
  const page = await siteText(base, path + "/ep-" + number, {Referer:base + "/"}, 2200);
  if (!page) return {stage:"WATCH PAGE FAIL"};
  const animeId = parseAnimeId(page);
  if (!animeId) return {stage:"ANIME ID MISSING"};
  const list = await requestJson(
    base + "/ajax/episode/list/" + encodeURIComponent(animeId) + "?vrf=" + vrfEncrypt(animeId),
    {headers:{Accept:"application/json, text/javascript, */*; q=0.01",Referer:base + path,"X-Requested-With":"XMLHttpRequest"}},
    2200
  );
  if (!list) return {stage:"EPISODE API FAIL"};
  const ep = parseEpisode(list.result, number);
  return ep && ep.ids ? {path:path, ep:ep} : {stage:"EPISODE NOT FOUND"};
}

// A known, matching MAL id wins. Without one to compare, only a sole candidate is safe.
async function chooseEpisode(found, number, expectedMal) {
  const opened = await Promise.all(found.paths.map(function(path){ return openEpisode(found.base, path, number); }));
  const usable = opened.filter(function(item){ return item.ep; });
  const expected = Number(expectedMal) || 0;
  const exact = usable.find(function(item){ return expected && Number(item.ep.mal) === expected; });
  if (exact) return exact;
  const unverifiable = usable.filter(function(item){ return !expected || !Number(item.ep.mal); });
  if (found.paths.length === 1 && unverifiable.length === 1) return unverifiable[0];
  if (usable.length) return {stage:"IDENTITY CONFLICT"};
  return {stage:(opened[0] && opened[0].stage) || "EPISODE NOT FOUND"};
}


function diag(stage, detail) {
  return {
    name: PROVIDER_NAME + " • DIAG " + String(stage || "UNKNOWN"),
    title: String(detail || stage || "AniKoto diagnostic"),
    url: DIAG_URL,
    quality: "DIAG",
    language: "Diagnostic",
    provider: PROVIDER_NAME,
    type: "mp4",
    subtitles: []
  };
}

async function timed(promise, ms) {
  let timer;
  try {
    return await Promise.race([
      Promise.resolve(promise).then(function(value){ return {ok:true,value:value}; }, function(error){ return {ok:false,error:String(error && error.message || error || "error")}; }),
      new Promise(function(resolve){ timer = setTimeout(function(){ resolve({ok:false,timeout:true}); }, ms); })
    ]);
  } finally {
    if (timer && typeof clearTimeout === "function") clearTimeout(timer);
  }
}

async function getStreams(inputId, mediaType, season, episode) {
  const requestedEpisode = String(mediaType || "tv").toLowerCase() === "movie" ? 1 : Number(episode || 1);

  const helperStep = await timed(loadIdentity(), 3000);
  if (!helperStep.ok || !helperStep.value) {
    return [diag(helperStep.timeout ? "IDENTITY LOAD TIMEOUT" : "IDENTITY LOAD FAIL",
      helperStep.error || "Could not load shared anime identity helper")];
  }

  const identityStep = await timed(
    helperStep.value.resolveAnimeIdentity(inputId, mediaType, season, episode, TMDB_API_KEY),
    8000
  );
  if (!identityStep.ok) {
    return [diag(identityStep.timeout ? "IDENTITY RESOLVE TIMEOUT" : "IDENTITY RESOLVE FAIL",
      identityStep.error || "Anime identity did not resolve within the diagnostic budget")];
  }

  let identity = identityStep.value;
  if (!identity || !identity.isAnime) {
    return [diag("IDENTITY NOT ANIME", "Shared identity returned no anime match for this item")];
  }

  const mappedEpisode = String(mediaType || "tv").toLowerCase() === "movie"
    ? 1 : Number(identity.mappedEpisode || requestedEpisode || 1);

  const isMovie = String(mediaType || "tv").toLowerCase() === "movie";
  const seasonNumber = Number(season == null ? 1 : season);
  if (!isMovie && seasonNumber === 0) {
    return [diag("UNSUPPORTED CONTENT", "Season 0 specials are not mapped to AniKoto entries")];
  }
  if (!isMovie && seasonNumber > 1) {
    const seasonStep = await timed(seasonIdentity(inputId, seasonNumber, identity), 8000);
    if (!seasonStep.ok || !seasonStep.value) {
      return [diag(seasonStep.timeout ? "SEASON RESOLVE TIMEOUT" : "NO SEASON MATCH", "S" + seasonNumber + " has no verified season entry")];
    }
    identity = seasonStep.value;
  }

  const searchStep = await timed(findSeries(identity), 8000);
  if (!searchStep.ok) {
    return [diag(searchStep.timeout ? "SEARCH TIMEOUT" : "SEARCH FAIL",
      searchStep.error || "Current AniKoto VRF search did not complete")];
  }

  const found = searchStep.value;
  if (!found) {
    return [diag("SEARCH NO MATCH",
      "Identity OK • no exact AniKoto title match • " + String(identity.title || (identity.animeAliases && identity.animeAliases[0]) || inputId))];
  }

  const chosenStep = await timed(chooseEpisode(found, mappedEpisode, identity.malId), 6000);
  if (!chosenStep.ok) return [diag("EPISODE API TIMEOUT", "Search OK • episode lookup did not complete")];
  const chosen = chosenStep.value;
  if (!chosen.ep) {
    return [diag(chosen.stage, "Search OK • requested mapped episode " + mappedEpisode + " was not verified")];
  }
  const ep = chosen.ep;
  found.path = chosen.path;

  const serverStep = await timed(requestJson(
    found.base + "/ajax/server/list?servers=" + encodeURIComponent(ep.ids),
    {headers:{Accept:"application/json, text/javascript, */*; q=0.01",Referer:found.base + found.path + "/ep-" + mappedEpisode,"X-Requested-With":"XMLHttpRequest"}},
    2200
  ), 2500);
  if (!serverStep.ok || !serverStep.value) {
    return [diag(serverStep.timeout ? "SERVER LIST TIMEOUT" : "SERVER LIST FAIL",
      "Episode API OK • ids present but server list failed")];
  }

  const servers = parseServers(serverStep.value && (serverStep.value.result || serverStep.value.html));
  if (!servers.length) {
    return [diag("SERVER LIST EMPTY", "Episode API OK • AniKoto returned no playable server rows")];
  }

  const stats = {targets:0, embeds:0, resolved:0, tcdn:0};
  const completed = [];
  const work = servers.map(async function(server) {
    try {
      const targetStep = await timed(requestJson(
        found.base + "/ajax/server?get=" + encodeURIComponent(server.id),
        {headers:{Accept:"application/json, text/javascript, */*; q=0.01",Referer:found.base + found.path + "/ep-" + mappedEpisode,"X-Requested-With":"XMLHttpRequest"}},
        1800
      ), 2100);
      if (!targetStep.ok || !targetStep.value) return null;
      stats.targets++;
      const target = targetStep.value;
      const embed = target && target.result && (typeof target.result === "string" ? target.result : target.result.url);
      if (!embed) return null;
      stats.embeds++;
      if (isTcdn(embed)) { stats.tcdn++; return null; }
      const resolvedStep = await timed(resolveEmbed(embed, found.base, found.base + found.path + "/ep-" + mappedEpisode), 3000);
      if (!resolvedStep.ok || !resolvedStep.value) return null;
      stats.resolved++;
      const row = rowFor(identity, season, requestedEpisode, server, resolvedStep.value);
      completed.push(row);
      const checked = await verifyRow(row);
      completed[completed.indexOf(row)] = checked;
      return checked;
    } catch (_) { return null; }
  });

  // A slow server must not discard the rows that already resolved.
  const allStep = await timed(Promise.all(work), 9000);
  if (!allStep.ok && !completed.length) {
    return [diag("EMBED RESOLVE TIMEOUT",
      "servers=" + servers.length + " targets=" + stats.targets + " embeds=" + stats.embeds + " tcdn=" + stats.tcdn + " resolved=" + stats.resolved)];
  }

  const playable = finalRows(allStep.ok ? (allStep.value || []).filter(Boolean) : completed);
  if (playable.length) return playable;

  return [diag("NO PLAYABLE EMBED",
    "servers=" + servers.length + " targets=" + stats.targets + " embeds=" + stats.embeds + " tcdn=" + stats.tcdn + " resolved=" + stats.resolved)];
}

if (typeof module !== "undefined" && module.exports) module.exports = {getStreams};
else globalThis.getStreams = getStreams;
