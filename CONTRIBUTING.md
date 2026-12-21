# Contributing

TileBoard-React is a wall-tablet/kiosk dashboard for technical users.
Please read the "Who TileBoard is for" section in the README first —
its non-goals (no GUI editor, no Lovelace integration, parity frozen)
define what belongs here.

## Development setup

```bash
npm ci
npm run dev
# open http://localhost:5173/?config=test — mock mode, no HA server needed
```

`?config=test` loads `public/config/test.js` with synthetic entities, so
every tile type can be developed and verified without Home Assistant.

## Before pushing

Run all four gates — CI runs the same plus the Playwright smoke tests:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e          # optional locally, required in CI
node scripts/check-size.mjs
```

## How changes land (GitHub Flow)

- `main` is always deployable. Never commit to `main` directly.
- Work on a short-lived branch: `feature/<desc>`, `fix/<desc>`, or
  `chore/<desc>`. Start from fresh `main`, rebase on latest `main`
  before opening or updating the PR. No merge commits.
- Open a PR to `main` (even for one-line changes) and use the PR
  template checklist.
- Commit messages: imperative present tense ("Add dark mode toggle").
- After the PR merges, delete the local branch.

## Scope rules

- New tile types or features need a demonstrated kiosk need — open an
  issue first. Maintenance (fixes, validation, security, accessibility)
  outranks feature growth.
- A new tile type must include: an entry in `public/config/test.js`, a
  mock entity, and a row in the README tile list.
- Never commit a personal config (`reference_config*.js`, `garage.js`,
  `stugan.js`, or anything with a real token). They are gitignored and
  Docker-ignored on purpose.
- Keep the runtime-config model: `config.js` sets `window.CONFIG` and
  is validated by the zod schema in `src/config/schema.ts`.

## Release checklist

Distilled from the v0.1.0 release:

1. `npm version x.y.z --no-git-tag-version` (updates `package.json` and
   the lockfile version field only).
2. Run the four gates above, plus `npm audit --omit=dev` — resolve or
   document every high/critical finding (see SECURITY.md).
3. Open and merge the bump PR.
4. Tag from merged `main`: `git tag vx.y.z && git push origin vx.y.z`.
   The publish workflow fails if the tag does not match
   `package.json`, then builds the GHCR image and cuts a GitHub Release
   with a static zip.
5. Verify: workflow green, `docker pull ghcr.io/burken-dev/tileboard:vx.y.z`
   works, dashboard loads from the image with `?config=test`, and a real
   OAuth login against Home Assistant succeeds (mock mode cannot cover
   this).
6. Time-to-dashboard check: a fresh reader following only the README
   should reach the first dashboard render in under 10 minutes. If not,
   fix the README in a follow-up PR before the next release.

Never rewrite or move a published tag; ship a patch release instead.

## Maintainer note

This project is maintained primarily for the author's own wall tablets and
kiosks, and shared as open source for technical users with similar needs.
Bug reports and pull requests aligned with the kiosk scope are welcome on a
best-effort basis, without guarantees of new feature expansion. If you can
regularly review PRs or help maintain releases, feel free to say so in an
issue.
