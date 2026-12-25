# Repository instructions

## Branch independence (permanent)

1. `Limitless-nexus` is the development and testing branch.
2. `Limitless-Master-Nexus` is the stable production branch. `Limitless-Provider-Lab` is for isolated experiments.
3. Neither release branch may depend on the other at runtime: no branch-head URLs, no commit pins taken from the other branch, no indirect or assembled links.
4. Provider repairs and new features are developed on Nexus first.
5. Automated testing does not constitute user approval.
6. Master integration requires the user's explicit confirmation after native Nuvio testing on Nexus.
7. Approved changes are transferred selectively and tested independently on Master.
8. Never merge Nexus wholesale into Master.
9. Never introduce Nexus-exclusive providers into Master without authorization.
10. Never commit, push, deploy or publish beyond what the current task authorizes.

Run `node scripts/check-branch-isolation.js --role=<master|nexus>` before proposing a change. See [docs/branch-isolation.md](docs/branch-isolation.md). Do not add an exception to `branch-isolation.allow.json` without the user's approval.

## Master specifics

- This is production. Change it only with explicit authorization.
- `custom/providers/{reanime,tubi,kisskh}-master.js` are generated. Edit `custom/bundles/` and run `node scripts/build-bundles.js`.
- Follow [NAMING_STANDARDS.md](NAMING_STANDARDS.md). Preserve provider inventory, identities, playback behaviour and rollback history.
