#!/usr/bin/env node
"use strict";
// Fails when this branch can reach code or configuration owned by another branch.
// Usage: node scripts/check-branch-isolation.js --role=master|nexus
// Exceptions live in branch-isolation.allow.json and are bound to a file hash.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const ROLES = {
  master: { branch: "Limitless-Master-Nexus", forbidden: /Limitless-nexus(?![\w-])|Limitless-Provider-Lab/ },
  nexus: { branch: "Limitless-nexus", forbidden: /Limitless-Master-Nexus|Limitless-Provider-Lab/ }
};
const REPO = "limitlessandre\\/limitless-nuviostream";
const PIN = new RegExp(REPO + "(?:\\/(?:raw|blob))?[\\/@]([0-9a-f]{7,40})\\/", "gi");
const UNNAMED_REF = new RegExp(REPO + "(?:\\/(?:raw|blob))?[\\/@](?:refs\\/heads\\/)?HEAD\\/", "i");
const DYNAMIC = new RegExp(REPO + "[^\"'`\\s]*(?:\\$\\{|[\"'`]\\s*\\+)", "i");
const OWN_URL = new RegExp("https:\\/\\/raw\\.githubusercontent\\.com\\/" + REPO + "\\/(?:refs\\/heads\\/)?([\\w.-]+)\\/([^\"'`\\s?#\\\\)]+)", "gi");
const SELF = new Set(["scripts/check-branch-isolation.js", "branch-isolation.allow.json"]);
const sha256 = text => crypto.createHash("sha256").update(text).digest("hex");

function inScope(file) {
  if (SELF.has(file) || /\.md$/i.test(file) || /^(tests|docs|research|diagnostic-safety)\//.test(file)) return false;
  return /^(custom|scripts|proxy|tools|\.github)\//.test(file) || /^[^/]+\.(json|js|ya?ml|toml)$/.test(file);
}

// files: Map of repository path -> text. isAncestor(sha) says whether a pin is own history.
function scan(files, role, { allow = [], isAncestor = () => false } = {}) {
  const rules = ROLES[role];
  if (!rules) throw new Error("role must be master or nexus");
  const issues = [], add = (file, code, detail) => issues.push({ file, code, detail });
  const allowed = new Set();
  for (const entry of allow) {
    const text = files.get(entry.path);
    if (text === undefined || sha256(text) !== entry.sha256 || !entry.reason) add(entry.path, "STALE_EXCEPTION", "file changed or missing; review it again");
    else allowed.add(entry.path);
  }
  for (const [file, text] of files) {
    if (!inScope(file) || allowed.has(file)) continue;
    const named = text.match(rules.forbidden);
    if (named) add(file, "OTHER_BRANCH_REFERENCE", named[0]);
    for (const pin of text.matchAll(PIN)) if (!isAncestor(pin[1])) add(file, "FOREIGN_PIN", pin[1]);
    if (UNNAMED_REF.test(text)) add(file, "UNNAMED_REF", "HEAD resolves to the default branch, which may be the other one");
    if (DYNAMIC.test(text)) add(file, "DYNAMIC_URL", "repository URL is assembled at runtime");
  }
  // Follow every provider the manifest ships, through any modules it downloads.
  if (files.has("manifest.json")) {
    let scrapers = [];
    try { scrapers = JSON.parse(files.get("manifest.json")).scrapers || []; }
    catch (_) { add("manifest.json", "MANIFEST", "not valid JSON"); }
    const queue = [], seen = new Set();
    const follow = (from, value) => {
      const matches = [...value.matchAll(OWN_URL)];
      for (const [, branch, target] of matches) {
        if (/^[0-9a-f]{7,40}$/i.test(branch) || branch === "refs") continue; // judged by FOREIGN_PIN
        if (branch !== rules.branch) add(from, "OTHER_BRANCH_REFERENCE", branch);
        else if (!files.has(target)) {
          // A folder prefix is completed at runtime; the branch was checked above.
          const folder = target.replace(/\/?$/, "/");
          if (![...files.keys()].some(file => file.startsWith(folder))) add(from, "MISSING_DEPENDENCY", target);
        }
        else queue.push(target);
      }
      return matches.length;
    };
    for (const scraper of scrapers) {
      const name = String(scraper.filename || "");
      if (/^[a-z]+:/i.test(name)) { if (!follow("manifest.json", name)) add("manifest.json", "EXTERNAL_PROVIDER", name); }
      else if (files.has(name.split("?")[0])) queue.push(name.split("?")[0]);
      else add("manifest.json", "MISSING_DEPENDENCY", name);
    }
    while (queue.length) {
      const file = queue.pop();
      if (seen.has(file) || allowed.has(file)) continue;
      seen.add(file);
      follow(file, files.get(file));
    }
  }
  return issues;
}

function read(root) {
  const listed = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root }).toString().split("\0");
  return new Map(listed.filter(file => file && fs.existsSync(path.join(root, file)))
    .map(file => [file, fs.readFileSync(path.join(root, file), "utf8")]));
}

function run(root, role) {
  const allowFile = path.join(root, "branch-isolation.allow.json");
  const allow = fs.existsSync(allowFile) ? JSON.parse(fs.readFileSync(allowFile, "utf8")) : [];
  // Needs full history (CI: fetch-depth 0); an unverifiable pin counts as foreign.
  const isAncestor = sha => { try { execFileSync("git", ["merge-base", "--is-ancestor", sha, "HEAD"], { cwd: root, stdio: "ignore" }); return true; } catch (_) { return false; } };
  return scan(read(root), role, { allow, isAncestor });
}

if (require.main === module) {
  const role = (process.argv.find(a => a.startsWith("--role=")) || "").slice(7);
  if (!ROLES[role]) { console.error("Usage: node scripts/check-branch-isolation.js --role=master|nexus"); process.exit(2); }
  const issues = run(path.resolve(__dirname, ".."), role);
  for (const issue of issues) console.error(`${issue.code} ${issue.file}: ${issue.detail}`);
  console.log(`branch isolation (${role}): ${issues.length} violation(s)`);
  process.exitCode = issues.length ? 1 : 0;
}
module.exports = { scan, run, sha256, ROLES };
