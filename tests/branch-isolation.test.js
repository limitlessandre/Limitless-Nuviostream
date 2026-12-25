"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { scan, sha256, ROLES } = require("../scripts/check-branch-isolation");

const raw = (ref, file) => `https://raw.githubusercontent.com/limitlessandre/Limitless-Nuviostream/${ref}/${file}`;
const manifest = filename => JSON.stringify({ scrapers: [{ id: "a", filename }] });
const codes = (entries, role = "master", options) => scan(new Map(Object.entries(entries)), role, options).map(i => i.code);
const own = raw("refs/heads/Limitless-Master-Nexus", "custom/providers/a.js");

test("a self-contained provider passes", () => {
  assert.deepEqual(codes({ "manifest.json": manifest(own), "custom/providers/a.js": "module.exports={}" }), []);
});
test("each role rejects the other branch, in code, config and workflows", () => {
  for (const file of ["custom/providers/a.js", "sources.json", ".github/workflows/x.yml"]) {
    assert.deepEqual(codes({ [file]: raw("refs/heads/Limitless-nexus", "x.js") }), ["OTHER_BRANCH_REFERENCE"]);
    assert.deepEqual(codes({ [file]: raw("refs/heads/Limitless-Master-Nexus", "x.js") }, "nexus"), ["OTHER_BRANCH_REFERENCE"]);
  }
});
test("indirect chains are followed from the manifest", () => {
  const files = { "manifest.json": manifest(own),
    "custom/providers/a.js": `load("${raw("refs/heads/Limitless-Master-Nexus", "custom/lib/b.js")}")`,
    "custom/lib/b.js": `load("${raw("refs/heads/some-other-branch", "c.js")}")` };
  assert.ok(codes(files).includes("OTHER_BRANCH_REFERENCE"));
  delete files["custom/lib/b.js"];
  assert.ok(codes(files).includes("MISSING_DEPENDENCY"));
});
test("a pin is allowed only when it is this branch's own history", () => {
  const files = { "custom/providers/a.js": raw("a".repeat(40), "x.js") };
  assert.deepEqual(codes(files), ["FOREIGN_PIN"]);
  assert.deepEqual(codes(files, "master", { isAncestor: () => true }), []);
});
test("assembled and unnamed-ref URLs are rejected", () => {
  assert.ok(codes({ "custom/a.js": raw("refs/heads/${branch}", "x.js") }).includes("DYNAMIC_URL"));
  assert.ok(codes({ "custom/a.js": '"https://raw.githubusercontent.com/limitlessandre/Limitless-Nuviostream/" + ref' }).includes("DYNAMIC_URL"));
  assert.deepEqual(codes({ "custom/a.js": raw("HEAD", "x.js") }), ["UNNAMED_REF"]);
});
test("an external manifest provider is rejected", () => {
  assert.ok(codes({ "manifest.json": manifest("https://example.invalid/a.js") }).includes("EXTERNAL_PROVIDER"));
});
test("this repository is self-consistent", () => {
  const role = require("node:fs").existsSync(require("node:path").join(__dirname, "../custom/bundles")) ? "master" : "nexus";
  assert.deepEqual(require("../scripts/check-branch-isolation").run(require("node:path").join(__dirname, ".."), role), []);
});
test("an exception stops applying when the file changes", () => {
  const text = "Limitless-nexus", allow = [{ path: "custom/a.js", sha256: sha256(text), reason: "reviewed" }];
  assert.deepEqual(codes({ "custom/a.js": text }, "master", { allow }), []);
  assert.deepEqual(codes({ "custom/a.js": text + " " }, "master", { allow }), ["STALE_EXCEPTION", "OTHER_BRANCH_REFERENCE"]);
});
test("docs and tests are not runtime", () => {
  assert.deepEqual(codes({ "README.md": "Limitless-nexus", "tests/x.js": "Limitless-nexus" }), []);
});
test("a brand name containing the branch name is not a reference", () => {
  assert.deepEqual(codes({ "proxy/wrangler.toml": 'name = "limitless-nexus-flixcloud"' }), []);
});
test("role names are the two release branches", () => assert.deepEqual(Object.keys(ROLES), ["master", "nexus"]));
