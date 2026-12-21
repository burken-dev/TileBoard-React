# ADR 0001: React/TypeScript rewrite with runtime config.js

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

The original TileBoard was an AngularJS app whose upstream repository
has been deleted (404); the newest maintained fork's code dates from
2022. AngularJS is end-of-life, and the legacy `api.js` client had no
typed, maintained successor in the codebase. The rewrite (Aug–Nov 2026)
ported tile types and behavior to React 19 + TypeScript + Vite, and
replaced `api.js` with the official `home-assistant-js-websocket`.

The rewrite deliberately broke the configuration format instead of
shipping a drop-in compatibility layer: legacy global constants became
string literals and the `$scope`/`api` function context became a typed
`FunctionContext`. Until now the shipped zod validation only checked a
small subset of the config, and no release existed (`0.0.0`, no tags).

## Decision

1. **React/TypeScript/Vite is the permanent stack.** No restart, no
   framework migration. The test suite (360+ tests) and lazy-chunk
   structure are assets, not accidental overhead.
2. **Runtime `config.js` stays the configuration model.** It sets
   `window.CONFIG`, is loaded without a rebuild, supports `?config=`
   multi-dashboard setups and full JavaScript functions, and is now
   validated against the zod schema: wrong types and missing required
   fields fail fast with the exact field path, while unrecognized keys
   preserve the dashboard and surface as console/UI warnings. `fullscreen`
   overlay tiles may omit `id`/`position` because `CameraPopup` inherits
   them from the parent tile, while `layout.camera` (`DoorEntryPopup`)
   and `multi` children require `id` and may omit `position`.
3. **Feature expansion is frozen until the productization baseline
   lands:** first versioned release, real validation + migration guide,
   security hardening (sanitized HTML, report-only CSP, Docker-ignore
   for personal configs), Swedish/English UI, accessibility baseline,
   and a browser smoke test. "Parity" with the deleted original is no
   longer a goal; the migration guide is the compatibility story.
4. **No Lovelace integration.** TileBoard remains a standalone
   wall-tablet/kiosk app for technical users. A Home Assistant add-on
   packaging experiment is tracked separately (ADR 0002) with explicit
   stop criteria.

## Consequences

- Users must migrate legacy configs by hand (guide provided); there is
  no automatic converter.
- Wrong types or missing required fields fail fast with the exact field
  path instead of rendering half-broken tiles, while unrecognized keys
  (e.g. legacy keys or custom helper properties) warn without crashing
  the dashboard.
- The kiosk niche is narrow by design: GUI-first users are served by
  Lovelace, and this project competes on runtime-code control, offline
  shell, and unattended-tablet reliability rather than breadth.
- Breaking changes to the config format from here on need a migration
  note in the release notes.
