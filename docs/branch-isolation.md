# Branch isolation

## How Master stays independent

- Every provider in `manifest.json` is one file on this branch.
- Re:ANIME, Tubi and KissKH are built from `custom/bundles/` (copies Master owns) by `scripts/build-bundles.js`. Their loaders serve those copies from memory.
- `custom/bundles/bundles.json` records where each copy came from. It is provenance only; nothing is fetched from those commits.

## The check

`scripts/check-branch-isolation.js` is identical on both release branches; only `--role` differs. It fails on:

- the other release branch or Provider Lab named in code, configuration, manifests or workflows;
- a repository commit pin that is not in this branch's history (needs a full clone);
- repository URLs that use `HEAD` or are assembled at runtime;
- manifest providers that are external or missing, following downloads between files.

## What it cannot detect

- File names appended to a folder URL: the branch is checked, the file is not followed.
- URLs built from fragments, encoded, or fetched from a service response or configuration at runtime.
- Code served by a third party that itself loads from the other branch.
- Services deployed from a branch (for example a Cloudflare Worker): the URL does not show which branch deployed it.
- Documentation, tests and research folders are not scanned.
- A commit present in both histories is accepted.

`tests/master-isolation.test.js` adds a runtime check with code hosts unreachable. It exercises only the paths reached without provider services, so it does not replace playback testing.

## Exceptions

`branch-isolation.allow.json` lists reviewed files with a content hash. Any edit to such a file voids the exception.
