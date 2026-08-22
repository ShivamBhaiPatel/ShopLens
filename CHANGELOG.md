# Changelog

Checkpoints of ShopLens. Format loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

**Convention:** cut a checkpoint after one major feature or a handful of fixes, and only from a state where
`pnpm turbo typecheck`, `lint`, `test`, and `build` all pass.

## How a release is cut

`.github/workflows/release.yml` bumps the root `package.json` version, writes this entry, tags, and creates
a GitHub Release — re-running CI's own gates first, so a tagged version that does not build cannot exist.

- **Actions → Release → Run workflow**, choosing `patch` / `minor` / `major`. Use `dry_run` to preview.
- **Push to `main`/`master` with `[release]` in the commit subject.** Size derives from Conventional Commits.

Write commit subjects as Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).

**Note:** this repo currently has only `master`, no `development` branch — see the report for the
recommended branching convention to adopt.

---

## [Unreleased]

No tagged releases yet.
