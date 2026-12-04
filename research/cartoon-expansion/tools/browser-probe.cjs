#!/usr/bin/env node
// Research probe: load a public embed page in headless Chromium and list the network requests that look like
// media manifests/files or JSON APIs (query strings redacted). Output is LIVE_HTTP lineage evidence only.
// usage: node browser-probe.cjs <url> [seconds]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2], secs = +(process.argv[3] || 25);
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch({ args: ['--no-sandbox'], proxy: proxy ? { server: proxy } : undefined });
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36' });
  const page = await ctx.newPage();
  const seen = [];
  page.on('response', r => {
    const u = r.url(), ct = r.headers()['content-type'] || '';
    if (/\.(m3u8|mp4|mkv|webm|vtt|srt)(\?|$)/i.test(u) || /mpegurl|video\/|json/i.test(ct)) seen.push(`${r.status()} ${r.request().method()} ${u.replace(/\?.*$/, '?…').slice(0, 150)} [${ct.split(';')[0]}]`);
  });
  try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }); } catch (e) { console.log('goto', e.message.slice(0, 80)); }
  for (const sel of ['video', '.jw-icon-display', '#player', 'button']) { try { await page.click(sel, { timeout: 1500 }); } catch {} }
  await page.waitForTimeout(secs * 1000);
  console.log([...new Set(seen)].slice(0, 40).join('\n') || '(no media/json responses)');
  console.log('title:', (await page.title()).slice(0, 80));
  await browser.close();
})();
