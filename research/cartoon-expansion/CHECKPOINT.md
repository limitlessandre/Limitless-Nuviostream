# Cartoon provider expansion — resume checkpoint

Branch: `ccr-aac41f4a-18xij8` (created from `origin/Limitless-nexus` @ a49099a). Master/Provider Lab untouched.
Drive docs 00–07 are READ-ONLY for this connector (canEdit=false), so all research is kept here as Markdown/CSV and must be synced to Drive manually (see "Drive sync").

## Current phase
Phase 1 (discovery) in progress → Phase 2 baseline → Phase 3 candidate probing.

## Environment facts (2026-12-04)
- Egress is proxy-allowlisted: many hosts return 000 (blocked). WCO hosts return 403 to curl. Live verification is limited to reachable hosts; record every block.
- `gh api` only reaches this repo; upstream repos are read via anonymous `git clone` (research clones in /home/user/research-clones, NOT committed) and raw.githubusercontent.com.
- No Nuvio Mobile/Desktop available → NATIVE_PLAYBACK is PENDING for everything.

## Resume
1. Read this file, `repo-catalog.csv`, `candidates.md`, `coverage-matrix.md`.
2. Continue at the "Next step" below.

## Next step
Probe reachable cartoon sources (supercartoons.net, www.topcartoons.tv, toonstream.me, kimcartoon.com.co, animetoon.org, vidsrc.to, 2embed.cc, multiembed.mov, vidzee.wtf, vidnest.fun, nontongo.win) for Western-cartoon episode matches.
