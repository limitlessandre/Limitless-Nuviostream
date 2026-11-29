# Native acceptance gate — initial KissKH/WCO update

Status: **PENDING, not a passing native report**. Record Desktop version/OS and Mobile 1.1.0-beta.4 device/OS, exact downloaded provider hashes from `artifact-hashes.json`, settings and timestamp. Source-contract assertions are not a substitute.

Refresh Nexus's repository/plugin list, verify KissKH 1.1.2 and WCO 2.9.1, disable **Playback → Reuse Last Link**, restart the app, then run a fresh search. If the native UI cannot refresh code, remove/re-add the Nexus manifest URL using normal repository controls. Do not erase unrelated account/application data to clear links.

| Route | Failure case expected | Genuine stream expected | Native result |
|---|---|---|---|
| Regular manual stream screen / in-player source picker | No clickable diagnostic row or player launch | Streams remain selectable | Pending |
| Regex Match, including a regex matching DIAG/all text | No diagnostic candidate | Matching media can play | Pending |
| First Stream | No diagnostic candidate | First eligible media can play | Pending |
| Next episode, prefer binge group enabled | No diagnostic candidate before/after search settles | Correct next episode plays | Pending |
| Next episode, binge-only/manual fallback variants | No diagnostic candidate | Valid preferred source works | Pending |
| Player resolve/startup fallback | No diagnostic candidate after a real source fails | Next valid source can play | Pending |
| Reuse disabled with a legacy bad link saved | Fresh failure result does not launch the saved URL | Fresh genuine media works | Pending |
| Legacy cached favicon / WCO sentinel with reuse enabled | **Known current-client vulnerability**, not fixed by provider publication; do not certify safe | Requires application cache guard/migration | Blocked on app change |
| P2P/debrid on/off, internal/external player | No failure result handed to any resolver/player | Genuine matching source remains usable | Pending |

Content checks: Guardian Fitz S0E2 four 1080p/720p DUB/HSUB streams; Amphibia S1E2 source Episode 1 combined package; ordinary AOT best 720p/480p lanes; AOT S0E7 no false OVA and sanitized internal `NO SPECIAL MATCH` if that remains the observed stage; Power Rangers Turbo S5E1 multipart identity and only currently valid media. Test a known working KissKH first-party title with subtitles, audio classification and headers intact. A site's current HTTP/metadata outage must remain an outage diagnosis, not a missing-title conclusion.

With no verified typed visible API, an empty failure result is expected; logs may expose the safe stage where supported. Do not expect a diagnostic card. Record actual extraction timing and source failure separately from player selection. Capture no tokens, private URLs, cookies or account information.

Proceed to the next individual provider only after the initial fresh-response safety and legitimate playback checks pass on both installed clients. The global **all-caches/all-entry-points** guarantee remains blocked until the application changes documented in README are implemented and validated. Master and Provider Lab remain out of scope.
