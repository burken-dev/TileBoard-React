# Security policy and threat model

## Reporting a vulnerability

Use GitHub's private vulnerability reporting for this repository
(Security → Report a vulnerability). Do not open a public issue for
security problems, and never include tokens in reports.

## Threat model

TileBoard-React is a wall-tablet/kiosk dashboard for technical users.
Its trust boundary is deliberate and narrow:

- **`config.js` is trusted code.** It is loaded at runtime from
  `/config/<name>.js`, sets `window.CONFIG`, and may define arbitrary
  JavaScript functions (`action`, `onReady`, field functions, …) that run
  in the browser with full page privileges. Anyone who can write to the
  config folder owns the dashboard. Serve the config folder only to
  people you trust, and never expose it publicly.
- **`scripts` loads arbitrary external JavaScript** before the app
  renders. Only list URLs you fully trust; a compromised CDN script gets
  the same privileges as `config.js`.
- **HTML in notifications and `custom_html` header items** is parsed
  through `parseHtmlToReact` (`src/utils/htmlParser.ts`), which strips
  dangerous tags (`script`, `iframe`, …), `on*` attributes, and
  `javascript:`/`vbscript:`/`data:` URLs. It replaced
  `dangerouslySetInnerHTML`, but treat entity data as untrusted input
  anyway: an attacker who can set entity states or notification text in
  Home Assistant controls what is rendered.

## Tokens

Two ways to authenticate to Home Assistant:

1. **OAuth (preferred).** The app obtains tokens via
   `home-assistant-js-websocket` and stores them in `localStorage`
   (`hassTokens`). This means any future XSS in the page is a token
   theft — another reason HTML rendering is sanitized. Keep the
   dashboard on a trusted network and use HTTPS in production.
2. **Long-lived `authToken` in `config.js` (plaintext).** Convenient for
   unattended kiosks, but anyone who can read `config.js` can read the
   token. Rotate it if the config file has been shared or exposed, and
   never commit a real token to git.

Never expose the dashboard to the internet without an authenticated
reverse proxy in front of it, regardless of token choice.

## Headers and CSP

The bundled nginx config sends `X-Content-Type-Options: nosniff`,
`Referrer-Policy: no-referrer`, and `Permissions-Policy` denying camera,
microphone, and geolocation. Content Security Policy is currently
**report-only**: the policy is tuned for a server URL, maps, camera
streams, HLS, and iframes that are all user-configured, so an enforcing
policy needs an observation period against real configs before it can
be turned on. Watch for `Content-Security-Policy-Report-Only` violations
in the browser console after upgrades; external URLs in `scripts` will
report until enforcing is decided.

## Dependencies

Run `npm audit --omit=dev` before tagging a release and resolve or
document every high/critical finding. Dependabot proposes weekly
patch/minor updates (see README, "Dependency maintenance"); majors are
reviewed manually.
