"use strict";
// Runs every shipped provider with GitHub and jsDelivr unreachable, which covers
// Nexus being offline or deleted. All other requests fail too, so this is offline.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const isCodeHost = url => /githubusercontent\.com|github\.com|jsdelivr\.net/.test(url);

for (const scraper of manifest.scrapers) {
  const file = scraper.filename.split("?")[0].replace(/^.*?\/custom\//, "custom/");
  test(`${scraper.id} downloads no code`, { timeout: 120000 }, async () => {
    const real = global.fetch, requested = [];
    global.fetch = async url => { requested.push(String(url)); throw new Error("network unavailable"); };
    try {
      const provider = require(path.join(root, file));
      await provider.getStreams("93405", "tv", 1, 1);
      await provider.getStreams("129", "movie");
    } finally { global.fetch = real; }
    assert.deepEqual(requested.filter(isCodeHost), []);
    // Every provider must have got past module loading to its own service calls.
    assert.ok(requested.length > 0, "provider made no request at all");
  });
}

test("generated bundles match custom/bundles", () => {
  for (const { file, text } of require("../scripts/build-bundles").build()) {
    assert.equal(fs.readFileSync(path.join(root, file), "utf8"), text, file);
  }
});
