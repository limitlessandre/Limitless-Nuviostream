> **Internet Archive = REJECTED / EXCLUDED (owner decision 2026-12-04): unstable user-upload retention.** Any Internet Archive row, column, count or result below is historical provenance only; it is NOT delivered, NOT on Nexus and NOT counted as coverage. Only Pluto TV from the feature branch was transferred.

# New provider notes, provenance and rollback (branch `ccr-aac41f4a-18xij8`, base = `origin/Limitless-nexus` a49099a)

Both providers are self-contained single files (no remote code, no embedded third-party secrets; they use the same public TMDB key already used by other Limitless providers). Both are enabled **only on this feature branch’s manifest**; their manifest `filename` points at this branch’s raw URL and must be re-pointed to `Limitless-nexus` when (and only if) the operator promotes them. Master/Provider Lab untouched.

## 1. Pluto TV — `limitless-pluto-cartoons` 0.1.0 — `custom/providers/pluto-cartoons-nexus-v1.js`
- **Source family:** Pluto’s first-party anonymous session API (`boot.pluto.tv/v4/start` → JWT), media search + VOD series/seasons, stitcher HLS. Not related to WCO, Tubi, Aoneroom (NetMirror/Vidlink), KissKH, AsiaFlix, AniKoto. No upstream third-party code was copied or traced.
- **Identity proof:** TMDB `name`/`original_name` must **exactly** (normalized) equal one `series` result; episode requires exact TMDB episode title **and** consistent coordinates (Pluto season, or Pluto number = season×100+episode). Mismatch ⇒ IDENTITY CONFLICT; absent ⇒ NO SERIES/EPISODE MATCH. Nearest-wrong-series (“Darla’s Book Club”) and wrong-title-at-right-number are negative tests.
- **Media validation:** master playlist `#EXTM3U` with variants, highest-bandwidth child playlist must list segments, first segment ranged GET must be 200/206 non-HTML. HLS is AES-128 (standard HLS key, not DRM-wrapped service).
- **Quality:** master has no `RESOLUTION`, segments are encrypted so height cannot be measured here ⇒ **Unknown Auto** (a path segment says `720pDRM` but filenames/paths are not quality evidence). If a master ever carries `RESOLUTION`, it is used (tested).
- **Audio/tag:** `[DUB]` only because the master’s own audio rendition is `LANGUAGE="en"`; otherwise `[UNK]`. HLS-internal subtitle renditions are not exposed as returned subtitle entries ⇒ not `[DUB+SUB]` per NAMING_STANDARDS.
- **Verified catalog (2026-12-04, US egress):** Daria S1 (13 eps). None of the other 19 lineup shows are in Pluto’s on-demand search (SpongeBob exists only as a linear “timeline”).
- **Limitations:** US-region catalog; ad breaks stitched in; bearer header required; token expiry vs Reuse Last Link; HLS adaptive master is a single row (no invented fixed tiers).

## 2. Internet Archive — `limitless-internet-archive-cartoons` 0.1.0 — `custom/providers/internet-archive-cartoons-nexus-v1.js`
- **Source family:** archive.org advancedsearch + `/metadata/{id}` + `/download/` (first-party). User-uploaded copies, so availability changes and takedowns are expected.
- **Identity proof:** item title must contain the TMDB show name and not match reaction/review/animatic/trailer/iso/mod/foreign/hard-sub markers; file must carry `SxxExx` **and** exact TMDB episode title in its path (both required; either alone = IDENTITY CONFLICT evidence, never returned). Item `language` metadata, when present, must be English.
- **Media validation:** ranged GET must return 200/206, non-HTML, with an MP4 `ftyp` signature. 401/403 ⇒ HTTP 403 (not “not found”).
- **Quality:** archive.org’s own server-measured `height` for that exact file (first-party metadata bound to the returned URL). Two highest distinct heights kept (tests: 1080/720 kept, 480 dropped).
- **Audio/tag:** archive.org has no audio-track metadata. English-original TMDB series (`original_language == en`) ⇒ documented trusted fallback `[DUB]`; foreign-marked items/files are rejected; **residual risk:** an unmarked foreign-audio upload cannot be excluded without native/ear verification. Subtitles are returned only for exact-episode .srt/.vtt files; language is `und` unless the file name states it; tag becomes `[DUB+SUB]` only then.
- **Omitted superior variants (recorded per standards):** Matroska/HEVC 10-bit 1080p copies (e.g. Gravity Falls complete-series BluRay, Regular Show S01–S08, Steven Universe item with no playable files) are intentionally skipped to stay MP4/H.264-compatible; this is why Regular Show returns 480p only and Gravity Falls S2E2 480p only. Revisit after native MKV/HEVC tests.
- **Combined packages:** Hey Arnold! S1E1 → file “S01E01 – Downtown As Fruits – Eugene’s Bike” (two segments; playback starts at the package beginning). S1E2 is refused (IDENTITY CONFLICT) because no standalone segment exists — correct fail-closed behavior.
- **Known gaps:** Ed Edd n Eddy item is access-restricted (HTTP 403); The Ren & Stimpy items are DVD ISOs; no usable items found for Owl House, Amphibia, Gumball, Steven Universe, SpongeBob, Ben 10, Star vs., Teen Titans, Danny Phantom, Rocko, Futurama.

## Tests and checks run (all offline unless noted)
- `node --test tests/cartoon-providers/*.test.cjs` → 25/25 (Pluto 11, Internet Archive 14).
- `node scripts/check-provider-standards.js tests/cartoon-providers/fixtures/*-strict.json --strict` → 0 errors both (static checker; not playback proof).
- Existing: `tests/provider-standards/*.test.js` 63/63, `diagnostic-safety/safety.test.js` 31/31, `tests/*.test.cjs` 60 pass / 4 fail — the **same 4 failures exist on unmodified Nexus** (asiaflix-probe, netmirror-device-candidate, netmirror-hls, netmirror-standalone); unrelated, not touched.
- Live (LIVE_HTTP): `data/live-matrix-2026-12-04.json` (160 runs), reproduce with the matrix script in CHECKPOINT.md.
- **NOT done:** any Nuvio Mobile/Desktop playback; every cell in the coverage matrix is NATIVE_PLAYBACK = PENDING.

## Rollback
Remove the two manifest entries (`limitless-pluto-cartoons`, `limitless-internet-archive-cartoons`) and restore `"version": "2.3.50"` — or `git revert` the commits listed in CHECKPOINT.md. No other provider/file changed. Bump provider `?rev=` when code changes so clients refresh.
