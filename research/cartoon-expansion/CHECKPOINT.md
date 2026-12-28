# Cartoon provider expansion — resume checkpoint (Nexus)

Updated: 2026-12-04. Working directly on `Limitless-nexus` (base a49099a) per the Dec 4 directive. Old branch `ccr-aac41f4a-18xij8` is read-only reference. **Internet Archive: REJECTED / EXCLUDED (unstable user-upload retention) — not ported, not counted.** Master/Provider Lab untouched.

## Standing rule: numbering/title audit (owner request 2026-12-05)
For every provider, before enabling, compare the source's episode numbering and titles against the TMDB episode list Nuvio searches with, and record any quirks in `PROVIDER_NOTES.md`: absolute vs per-season numbering, season*100+episode codes, specials/Season 0, combined or split multi-part episodes, different production vs air order, renamed or alternate titles, differing series editions/years, and sources that merge or split seasons. Match on title AND coordinates; never accept a title-only or number-only hit; add a regression test per quirk found.

- Pluto TV audit: Daria S1 13/13 titles identical to TMDB; Pluto numbers are season*100+episode (101..113). Only S1 exists, later seasons fail closed.

## Scoreboard
| Source | State | Notes |
|---|---|---|
| Pluto TV (`limitless-pluto-cartoons` 0.1.1) | NEXUS_READY_FOR_NATIVE | Daria S1E1–3 live OK; identity tightened in 0.1.1 (title AND coordinate: Pluto number = S*100+E, or season+episode). Native playback PENDING USER TEST |
| PBS KIDS (`limitless-pbs-kids` 0.1.0) | NEXUS_READY_FOR_NATIVE | Animated PBS series (Arthur, Cyberchase, Wild Kratts, Molly of Denali, Nature Cat, Clifford, WordGirl, Peg + Cat live OK; Curious George is DRM). Native playback PENDING USER TEST |
| Internet Archive | REJECTED | historical only |
| 111477, PrimeSrc, vidfast | BLOCKED (Cloudflare/token) | not bypassed |
| vidrock, vidsrc family, vidnest, nontongo, 2embed | BLOCKED/REJECTED | obfuscation, rotating tokens or no media |
| Kodi / SkyStream / Hikari / Stremio / SA7ANI readable providers | DISCOVERED | next mining targets |
| movy.sx (`api.wecollege.net`, Euthopiar plugin `movy.js`) | BLOCKED | 2026-12-04: /seed and sources endpoints return Cloudflare 403 HTML from this environment; not bypassed |
| bingr / 7movies / fmovies (Euthopiar plugins) | REJECTED as independent families | aggregate vidrock/vidnest/cinezo/punkflix/vidbolt embeds (403 or already BLOCKED) |
| freekz.to | REJECTED as independent | uses Aoneroom (same family as NetMirror/Vidlink) |

Nexus commit log for this effort is appended below as each provider lands.

- `0e359fc` Pluto TV 0.1.1 (manifest 2.3.51). Verified: raw Nexus file SHA-256 == local `ba85b377…`; 11/11 Pluto tests, strict fixture 0 errors, 94/94 standards+diagnostic-safety tests; live Daria S1E1/S1E3 OK, S3E5 NO EPISODE MATCH. Native playback PENDING USER TEST.

- 2026-12-05 round 2: Kodi add-ons mined, Xumo/Plex/Nepu/movienestbd/allmovieland/vaplayer triaged in `candidates.md` — no further accessible, independent, non-token-gated family found from this sandbox (datacenter IP + egress allowlist). Drive rolling doc: 11 CLAUDE ROLLING PROGRESS.

- 2026-12-25 round 3: Stremio, SkyStream, Hikari and 8 Nuvio manifest repos mined (see `candidates.md` Round 3); no unblocked independent family found. Classics mapping documented in `CLASSICS-TMDB-MAPPING.md` (deferred).

- 2026-12-28: Tubi wrong-series bug FIXED on Nexus (1.3.8, see `TUBI-WRONG-SERIES-BUG.md`); NEXUS READY FOR USER TEST. Master 1.3.2 still affected (needs explicit approval). Owner directive on Vidrock/VidSrc prototypes: declined (unlicensed sources); licensed sources only.

- 2026-12-28: PBS KIDS 0.1.0 added (manifest 2.3.55). Numbering audit: PBS gives no season/episode numbers and its air dates often differ from TMDB, so matching is by TMDB episode title (two-segment "A/B" files labelled; "(ASL)" copies used only when alone; unmatched titles fail closed). US service with expiring episodes. Coverage is by title overlap only, so many episodes return nothing. Tests: 7/7 `pbs-kids.test.cjs`, strict fixture 0 errors.

**Resume action:** continue mining Kodi `plugin.video.*`, SkyStream/Hikari plugin lists and Stremio addons returning direct HTTP streams for an unblocked, non-Aoneroom, non-embed-aggregator family; 2 of the target ≤10 providers exist (Pluto TV, PBS KIDS), plus the repaired Tubi.

---
# Historical Phase-1 checkpoint (feature branch; IA content superseded)

Updated: 2026-12-04. Branch `ccr-aac41f4a-18xij8` (from `origin/Limitless-nexus` a49099a). Master/Provider Lab untouched. Provider file SHA-256 (prefix, taken before the final commit): pluto `1ddcac878135ca3a…`, internet-archive `b2c6ec21c1782c54…` — recompute with `sha256sum` after any edit.

## Status by phase
| Phase | State |
|---|---|
| 1 Discovery catalog | DONE (63 entries in `repo-catalog.csv`; 40 CloudStream repo.json crawled → `data/cloudstream-repo-plugins-2026-12-04.json`, 804 plugin entries; HEAD SHAs in `data/github-heads-…json`). Kodi/SkyStream/Hikari/Aniyomi add-ons are only DISCOVERED, not mined. |
| 2 Baseline (TMDB IDs/episode titles) | DONE for 20 shows (see `coverage-matrix.md`); Looney Tunes/Tom & Jerry classics NOT mappable (TMDB has no usable episode graph) |
| 3 Candidates | 24 candidates reviewed (`candidates.md`); 2 implemented, 1 high-value lead BLOCKED (111477), 1 BLOCKED (PrimeSrc) |
| 4 Standards | Both providers: canonical names, bounded requests, typed internal diagnostics, strict checker clean. Visible diagnostics: INTERNAL-ONLY – CLIENT BLOCKER (`DIAGNOSTICS.md`) |
| 5 Verification | LIVE_HTTP only. NATIVE_PLAYBACK = PENDING everywhere (no client in sandbox) |

## Commits
`0da22b5` checkpoint · `aee6fba` catalog+candidates · `6dfc76e` Pluto TV provider · (next commit) Internet Archive provider, coverage matrix, notes. Rollback: `PROVIDER_NOTES.md#rollback`.

## Reproduce
```sh
node --test tests/cartoon-providers/*.test.cjs                       # 25 offline tests
node scripts/check-provider-standards.js tests/cartoon-providers/fixtures/pluto-strict.json --strict
node scripts/check-provider-standards.js tests/cartoon-providers/fixtures/internet-archive-strict.json --strict
node research/cartoon-expansion/tools/live-matrix.cjs research/cartoon-expansion/data/live-matrix-NEW.json   # live, needs egress to pluto/archive.org/TMDB
node research/cartoon-expansion/tools/browser-probe.cjs <embed-url> 25   # lineage probe (Playwright)
```

## Drive sync (connector cannot edit these docs: canEdit=false)
Copy into Drive: `repo-catalog.csv` → doc 05 (or a Sheet); `coverage-matrix.md` → doc 06; `candidates.md` + this file → doc 03/04; `DIAGNOSTICS.md` → doc 07 appendix. Nothing here contains tokens/cookies/private stream URLs.

## Next steps (in order)
1. Operator: native Nuvio Mobile/Desktop acceptance of both providers using `diagnostic-safety/NATIVE_VALIDATION.md` (manual, First Stream, Regex, binge, next-episode, fallback, Reuse Last Link; plus Pluto Authorization-header playback and IA 1080p MP4 + .srt).
2. Operator decision on 111477 (Cloudflare-gated open directory covering ~20 lineup shows) and PrimeSrc: only an authorised access path can unblock; do not bypass.
3. Decide on Matroska/HEVC support for IA (would lift Regular Show/Gravity Falls S2/Steven Universe-type items to 1080p).
4. Mine remaining ecosystems for further first-party free sources (Kodi `plugin.video.*`, SkyStream/Hikari plugin lists); clean-room study of vidrock/vidsrc chains only if licence-safe.
5. Commission the typed-diagnostics client change (see `DIAGNOSTICS.md`).
6. Pre-existing failing suites on Nexus (4 NetMirror/AsiaFlix probes) need separate triage.

## Environment notes
Egress is allowlisted (many hosts unreachable; WCO hosts 403), `gh api` only reaches this repo, upstream repos were read via anonymous `git clone` into `/home/user/research-clones` (not committed). Executing third-party obfuscated provider code was refused by the session’s permission classifier and was not worked around; static reading + direct HTTP probes were used instead.
