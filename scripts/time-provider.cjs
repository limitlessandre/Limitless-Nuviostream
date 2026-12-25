#!/usr/bin/env node
"use strict";
// Times one published provider from this machine and lists every request.
// Needs Node 18+. Prints hosts and paths only, never query strings.
//   node time-provider.cjs <wco|tubi|...> <tmdbId> <tv|movie> [season] [episode] [--nexus]
const args = process.argv.slice(2).filter(a => a !== "--nexus");
const branch = process.argv.includes("--nexus") ? "Limitless-nexus" : "Limitless-Master-Nexus";
const [name, id, type, season, episode] = args;
if (!name || !id || !type) {
  console.error("Usage: node time-provider.cjs <provider> <tmdbId> <tv|movie> [season] [episode] [--nexus]");
  process.exit(2);
}
const base = `https://raw.githubusercontent.com/limitlessandre/Limitless-Nuviostream/refs/heads/${branch}/`;
const real = globalThis.fetch;
let started = 0;
const log = [];
const short = url => { try { const u = new URL(url); return u.host + u.pathname.slice(0, 60); } catch (_) { return "?"; } };
globalThis.fetch = async (url, options) => {
  const at = Date.now();
  const entry = { at: at - started, url: short(String(url)), status: "pending", ms: null };
  log.push(entry);
  try { const res = await real(url, options); entry.status = res.status; return res; }
  catch (error) { entry.status = error.name || "error"; throw error; }
  finally { entry.ms = Date.now() - at; }
};

(async () => {
  const manifest = await (await real(base + "manifest.json")).json();
  const scraper = manifest.scrapers.find(s => s.id === "limitless-" + name);
  if (!scraper) throw new Error("No provider limitless-" + name);
  const source = await (await real(scraper.filename)).text();
  const module = { exports: {} };
  new Function("module", "exports", "require", source)(module, module.exports, require);
  started = Date.now();
  const rows = await module.exports.getStreams(id, type, season ? +season : undefined, episode ? +episode : undefined);
  const total = Date.now() - started;
  console.log(`${scraper.id} ${scraper.version} (${branch}) ${id} ${type} ${season || ""} ${episode || ""}`);
  console.log("start_ms  took_ms  status  request");
  for (const e of log) console.log(`${String(e.at).padStart(8)}  ${String(e.ms ?? "-").padStart(7)}  ${String(e.status).padStart(6)}  ${e.url}`);
  console.log(`TOTAL ${total} ms, ${rows.length} row(s): ${rows.map(r => r.name).join(" | ")}`);
  process.exit(0);
})().catch(error => { console.error("Failed:", error.message); process.exit(1); });
