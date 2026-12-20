# ADR 0002: Home Assistant add-on / Ingress packaging (experiment)

- **Status:** Deferred — spike skeleton exists, adoption decision pending measurement on a real Home Assistant instance
- **Date:** 2026-12-20

## Context

The Docker image requires the user to run a container and mount a
config folder — a higher onboarding bar than installing an add-on from
the Home Assistant Supervisor UI. The competing standalone dashboard
ha-fusion ships exactly that add-on path. Before investing in add-on
packaging (a permanent release/maintenance surface), the plan requires
measured evidence that it shortens time-to-dashboard, with explicit
stop criteria.

## Spike (branch `feature/ha-addon-spike`, not merged)

- `addon/config.yaml` — ingress add-on definition (`ingress_port: 80`,
  `server_url` / `auth_token` options).
- `addon/Dockerfile` — stock GHCR image plus `jq`.
- `addon/run.sh` — generates a minimal `config.js` from add-on options
  and execs the stock nginx entrypoint behavior. Importing a full user
  config into the add-on volume is adoption work, not spike work.

Expected friction points to verify on a real instance: absolute asset
and `/config/` paths under the ingress prefix, and authentication
(ingress-proxied traffic has no OAuth redirect flow; the spike relies
on the long-lived token option, which ADR 0001's threat model treats
as a trusted-network credential).

## Baseline measurement

Docker path, this machine, image already pulled: `docker run` to first
HTTP response containing the app title ≈ 0.2 s (warm start; excludes
pull and config editing, which the README's ≤10-minute onboarding
protocol in CONTRIBUTING.md covers).

The add-on path has **not** been measured: no Home Assistant Supervisor
instance is available in the execution environment. Adoption requires,
on a real instance:

1. Install the spike add-on locally and record time from "open add-on
   store" to first dashboard render, same protocol as the Docker
   baseline, three test users.
2. Confirm ingress asset/config loading and the auth path above.

## Decision (deferred, with stop criteria)

- **Stop / reject** if the add-on path does not clearly shorten
  time-to-dashboard versus Docker, **or** if per-release add-on
  maintenance is estimated at more than 2 weeks of maintainer time.
- **Adopt** only if both criteria pass with margin; then `addon/` lands
  via its own PR and versions follow the `vX.Y.Z` tag flow.

Until that measurement exists, Docker remains the only supported
distribution (ADR 0001). Revisit when a second maintainer is available
or a user requests the add-on path with a concrete kiosk setup.
