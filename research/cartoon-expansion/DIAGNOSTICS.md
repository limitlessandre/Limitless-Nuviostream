> **Internet Archive = REJECTED / EXCLUDED (owner decision 2026-12-04): unstable user-upload retention.** Any Internet Archive row, column, count or result below is historical provenance only; it is NOT delivered, NOT on Nexus and NOT counted as coverage. Only Pluto TV from the feature branch was transferred.

# Visible-diagnostic status for the new providers (2026-12-04)

## Client contract re-check (read-only)
`PluginRuntime.parseJsonResults` was re-read on today's heads: NuvioDesktop `Dev` @ `61ffbf9fe212` and NuvioMobile `cmp-rewrite` @ `81938a3b62b2` (files fetched from raw.githubusercontent.com; SHA-256 prefixes `60666cbf3940…` / `0f52e395b3f7…`). Both still:
- require a non-blank `url` string/object (`takeIf { it.isNotBlank() }` → `mapNotNull`), otherwise the row is **dropped**;
- have no typed diagnostic/status discriminator; read only `title|name, url, quality, size, language, provider, type, seeders, peers, infoHash, headers, subtitles[{url,language,name,headers}], behaviorHints.clearKeys`.

(The pinned compatibility doc used `1ece6d7…`; newer heads did not change this parser contract in the inspected function.)

## Decision for both new providers
| Provider | Status |
|---|---|
| Pluto TV 0.1.0 | **INTERNAL-ONLY – CLIENT BLOCKER** |
| Internet Archive 0.1.0 | **INTERNAL-ONLY – CLIENT BLOCKER** |

On any failure each provider returns `[]` (no fabricated URL) and records a canonical, sanitized record `Provider • DIAG CODE • Concise Explanation (• SxEy)` in an in-memory log (`module.exports.lastDiagnostics`) and via `console.log`. Codes actually emitted: NO SERIES MATCH, NO EPISODE MATCH, IDENTITY CONFLICT, NO VALID MEDIA, HTTP 403/429/503 (only when observed), NETWORK FAILED, TIMEOUT, METADATA FAILED, UNSUPPORTED CONTENT, RUNTIME ERROR, EXTRACTION FAILED. Diagnostics are produced only when no valid stream remains; success emits none. Offline tests assert: grammar, ≤240 chars, no URL/token text, HTTP-status fidelity (503 is never “not found”), no diagnostic on success.

## Why no link-bearing workaround was shipped
The user allows a *tested* link-bearing adapter. It was **not** adopted because it cannot be validated here: no Nuvio Mobile/Desktop client, display, or Android device is available in this sandbox (the prior migration doc records the same limit: libmpv/X unavailable). Without native evidence for manual click, Regex, First Stream, binge-group, next-episode, fallback, P2P/debrid, external player and **Reuse Last Link/stale cache**, a diagnostic URL would risk exactly the autoplay/cache hazard documented in `diagnostic-safety/README.md`. The WCO hashless magnet is only path-scoped evidence and is not reused. HTTP icons/placeholder videos/`data:` URLs are not used.

## Proposed solution for review (needs separately authorised Nuvio client work)
1. Typed envelope from the plugin runtime: e.g. `{ streams: [...], diagnostics: [{ provider, code, message, season, episode }] }`, legacy array still accepted.
2. Render diagnostics as non-interactive status rows, excluded from manual/first/regex/binge/fallback/P2P/debrid/external-player/cache paths by type, not by name.
3. Refuse diagnostic cache writes; validate/purge cached links.
4. Native acceptance matrix per `diagnostic-safety/NATIVE_VALIDATION.md`.
Until then the visible-dialog requirement stays **BLOCKED** (not “done”).

## Other Pluto-specific runtime caveats (affect “Reuse Last Link”)
- The Pluto row carries an `Authorization: Bearer <session JWT>` header required for the master **and** child playlists (verified: child playlist → HTTP 401 without it, 200 with it; segments are public). The session token has a ~8 h refresh window (`refreshInSec` 28800), so a cached/reused Pluto link can go stale → playback failure rather than a wrong video. Test with Reuse Last Link on/off natively.
- Pluto stitches its own ad breaks into the playlist even with `serverSideAds=false` (observed: ≈1295 s of content plus ≈570 s of ad/bumper segments for one 30-minute Daria slot).
