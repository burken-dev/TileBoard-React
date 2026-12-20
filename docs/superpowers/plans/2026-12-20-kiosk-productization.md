# Kioskproduktisering v0.1.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produktisera TileBoard-React som smal väggtablet-/kioskprodukt för tekniska användare (analysens **D + B-delar**) med verklig konfigurationsvalidering, säkerhetshärdning, release v0.1.0, svensk/engelsk UI-ordlista, a11y-baslinje och E2E-rökprov.

**Architecture:** Befintlig React 19/TS/Vite-app med runtime-laddad `config.js` (`window.CONFIG`) behålls oförändrad i grunden. Varje uppgift är ett eget GitHub-flow-PR som levererar en verifierbar delförbättring; ingen ny arkitektur, ingen GUI, ingen Lovelace-integration.

**Tech Stack:** React 19, TypeScript, Vite, zod 4, Vitest + jsdom (befintligt), Playwright (ny devDependency i Task 6), nginx/Docker, GitHub Actions (GHCR-publish finns redan).

**Spec:** `docs/analysis/2026-12-20-konkurrensanalys.md` (§9 R1–R9, §3 findings F1–F13, §8 inriktningsdom D+B)

## Global Constraints

- GitHub Flow enligt `AGENTS.md`: aldrig commit till `main`; varje task på egen branch (`feature/…`, `fix/…`, `chore/…`), PR till `main`, rebase på senaste `main` före PR, inga merge-commits. Efter merge: `/finish-branch`.
- Fulla grindar **före push** i varje task (definieras en gång här, refereras som `GATES` nedan):
  ```bash
  npm run lint && npm run typecheck && npm run test && npm run build
  ```
- Analysens dom gäller som scope-grind: **D (kiosk/tablet-nisch) + B:s release/config-DX**. Ingen GUI-editor (B-full), ingen Lovelace-kort/panel-rewrite (C avvisad), inga nya tile-typer eller funktioner utan issue som påvisar kiosk-behov (§8 "Sluta/skjut upp"). "Parity" med originalet är fryst.
- Behåll: runtime-`config.js`, `FunctionContext` (`src/utils/functions.ts`), `?config=test` mockläge, lazy popups/chart/hls/exif, Docker-configmounten. Gör inte om det som redan är bra (§7).
- Första tagg/release `v0.1.0` sker i Task 3, först efter att Task 1 (R2) och Task 2 (R3) är mergade. Inga HACS/Marketplace-åtgärder i den här planen; Task 9 är ett avgränsat add-on-experiment.
- CSP sätts **report-only** i den här planen (ingen enforcing). OAuth-flödet (`getAuth`, `hassTokens` i localStorage) ändras inte; tokenhantering dokumenteras i hotmodellen.
- i18n endast `sv`/`en`. Standard utan `locale`-config i `config.js` är **engelska** (oförändrat beteende mot dagens date-fns-default); `locale: 'sv-se'` ger svensk UI och datum.
- Utgångsläge vid planering (verifiera i Task 1 steg 1): `origin/main` = `e53bc0b0`, `package.json` version `0.0.0`, `npm audit --omit=dev` = 0 sårbarheter (beroendeuppdateringen från 2026-11-25 är redan landad — upprepa den inte).
- Commit-meddelanden: imperativ presens, engelska (befintlig stil, t.ex. "Add dark mode toggle").

## Review Focus

- **Befintliga produktionsconfigs:** fält med funktionsvärden, `id: {}`, `state: false`, CSS-objekt och alla nycklar i `public/config/test.js` + `config.example.js` ska fortfarande validera efter strikt zod (Task 1). Tyst avvisning av giltiga configs = tasken misslyckad.
- **CSP-`add_header`-arv i nginx:** `add_header` i en `location` ersätter server-nivås headers. Headers som bara sätts i `server`-blocket saknas på `/config/` och `/assets/` — verifiera headers på alla tre sökvägarna (Task 2).
- **OAuth-regression:** varken zod eller headers ändrar auth-vägarna, men Task 3:s release verifieras med riktig OAuth-inloggning mot en HA-instans före tagg — mockläget täcker inte detta.
- **Tangentbordshanterare dubbeltriggar:** Enter/Space på inre fokuserade kontroller (knappar, sliders, select) inuti en tile får inte också aktivera tilen (Task 5, `target === currentTarget`-villkor).
- **Locale-standard flippar:** användare utan `locale` får inte byta språk oavsiktligt; `sv` gäller bara när configens locale börjar med `sv` (Task 4).

## File Structure

Nya filer:

- `docs/migration-from-original-tileboard.md` — migreringsguide från originalets configformat (Task 1)
- `SECURITY.md` — hotmodell + token-/scriptvägledning (Task 2, kompletteras i Task 8)
- `src/i18n/translations.ts` + `.test.ts` — sv/en-ordlista, `resolveUiLocale`, `translate` (Task 4)
- `src/components/popups/usePopupBehavior.ts` — Escape/fokus för popups (Task 5)
- `playwright.config.ts`, `e2e/smoke.spec.ts` — webbläsar-rökprov mot mockläget (Task 6)
- `scripts/check-size.mjs` — gzip-budget för byggoutput (Task 6)
- `CONTRIBUTING.md`, `.github/ISSUE_TEMPLATE/{bug_report,feature_request}.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/adr/0001-react-rewrite-runtime-config.md` (Task 8)
- `addon/{config.yaml,Dockerfile,run.sh}` + `docs/adr/0002-ha-addon-ingress.md` — spike, egen experimentbranch (Task 9)

Ändrade filer koncentreras till: `src/config/schema.ts` (+test), `nginx.conf`, `.dockerignore`, `src/components/{Notifications,HeaderItem,Tiles…}.tsx`, `src/utils/locale.ts`, `src/tiles/actions.ts`, `styles/main.less`, `.github/workflows/{publish,ci}.yml`, `README.md`, `package.json`/`package-lock.json`.

Omfattning: R1–R9 i analysen delas upp i tre faser — P0 (Task 1–3), P1 (Task 4–7), P2 (Task 8–9). Task 9 är ett tidsbegränsat experiment med eget beslutsmål, inte en del av v0.1.0.

---

### Task 1: R2 — Verklig zod-validering + migreringsguide (P0)

**Files:**

- Modify: `src/config/schema.ts`, `src/config/schema.test.ts`, `README.md` (sektionen "Breaking changes vs the original", rad 605–610)
- Create: `docs/migration-from-original-tileboard.md`
- Modify only if validation exposes real typos: `public/config/test.js`, `public/config/config.example.js`

**Interfaces:**

- Consumes: `TileBoardConfig`/`TileConfig` m.fl. i `src/config/types.ts` (typdefinitionerna är sanningskälla för schemat); befintliga tester i `schema.test.ts`.
- Produces: `validateConfig(raw: unknown): ConfigResult` och `ConfigResult` med **oförändrade signaturer**; `TILE_TYPES`-konstanten oförändrad. `configSchema` blir strikt (`z.strictObject` i zod 4) på varje konfigurationsnivå och returnerar parsade data i stället för `raw as TileBoardConfig`-casten. `loadConfig()` i `src/config/load.ts` behöver ingen ändring.

- [ ] **Step 1: Baslinje + skriva de fallerande testerna**

Verifiera utgångsläget: `git log --oneline -1` (förväntas `e53bc0b0` eller senare), `npm audit --omit=dev` (förväntas 0). Lägg till i `src/config/schema.test.ts`, alla ska faila mot dagens schema utom de två sista:

- `rejects unknown top-level key` — `{...minimalValidConfig, serverURLl: 'x'}` → `ok:false`, fel nämner `serverURLl`.
- `rejects unknown tile key` — tile med `widht: 2` → `ok:false`, felvägen innehåller `pages[0].groups[0].items[0].widht`.
- `rejects wrong scalar types` — var för sig: `tileSize: '150'`, `timeFormat: 13`, `transition: 'spin'`, `menuPosition: 'top'` → alla `ok:false` med fältnamn i felmeddelandet.
- `accepts function values for action, onReady and event action` — tile med `action: () => {}`, config med `onReady: () => {}` och `events: [{command:'x', action: () => {}}]` → `ok:true`.
- `accepts shipped example and test configs` — ladda `public/config/test.js` och `public/config/config.example.js` med samma `new Function('window', …)`-harness som `src/config/mock.test.ts:9-12` (window-stub: `{ location: { origin: 'http://localhost:5173', hostname: 'localhost' } }` — `config.example.js` använder `location.hostname`) och kör `validateConfig` → båda `ok:true`.

Run: `npm run test -- src/config/schema.test.ts`
Expected: FAIL på de tre första testgrupperna (okända nycklar och fel typer passerar i dag).

- [ ] **Step 2: Bygg det fulla schemat i `src/config/schema.ts`**

Spegling av `src/config/types.ts`, i tre commits/granskable steg:

1. Toppnivå + page + group strikt: enums från typerna (`transition`, `entitySize`, `menuPosition`, `groupsAlign`, `displayMode`, `notiesPosition`, `timeFormat: z.union([z.literal(12), z.literal(24)])`), `scripts: z.array(z.string())`, `locale/mock/events/screensaver/header` som egna scheman (punkt 3).
2. Tile-schemat rekursivt (`z.lazy`) inklusive `items` (multi), `fullscreen`, `layout: {camera, tiles, page}`, `slider`/`sliders`, `history`, `graph`, `slides`. Alla `Field<T>`-fält från `TileConfig` accepteras som värde **eller** funktion: definiera en hjälpfunktion, t.ex. `const field = <T>(s: z.ZodType<T>) => z.union([s, isFunction])` där `isFunction = z.custom((v) => typeof v === 'function')`. `id` behåller `z.union([z.string(), z.record(z.string(), z.unknown())])` (tomt objekt `id: {}` ska fortfarande godkännas, befintligt test). `state` tillåter även `z.literal(false)`.
3. `screensaver` (inkl. `slides`, `buttons`, `buttonsPosition`-enum), `header`/`header items` (inkl. `type`-enum från `HeaderItemType`), `events` (`command: string`, `action: function` obligatoriska), `clockStyles`/`styles`-fält som `z.record(z.string(), z.unknown())`.

Byt returen i `validateConfig` till `{ ok: true, config: result.data }` (inga transforms/coercion i schemat — data är då likvärdig med råconfigen utom att okända nycklar avvisats). Ta bort `as TileBoardConfig`-casten.

- [ ] **Step 3: Kör riktade tester + grindar**

Run: `npm run test -- src/config/schema.test.ts src/config/mock.test.ts && GATES` (ersätt `GATES` med kommandona ovan)
Expected: alla gröna. Om `accepts shipped example…` failar: rätta verkliga stavfel i `test.js`/`config.example.js` (inte schemat) och upprepa.

- [ ] **Step 4: Migreringsguide + README**

Skapa `docs/migration-from-original-tileboard.md` med härledning från `src/config/types.ts` och `README.md:605-610`:

- Konstantmappning (legacy global → strängliteral): `TYPES.*` → tile-typsträngar ur `TILE_TYPES`, `CUSTOM_THEMES.*` → temanamnen i `README.md:599`, `TRANSITIONS.*` → `transition`-enum i typerna, `DISPLAY_MODES`/`displayMode`-värden.
- Funktionsmappning: `$scope`/`api` borta → `this`-kontext enligt `FunctionContext` (`src/utils/functions.ts`, typerna rad 30–45): `api.callService` → `callService(domain, service, data)`, tillstånd via `this.states`, sidbyte `this.openPage`, `memo`/`uiState` oförändrade.
- `date`-format: date-fns-tokens i stället för Angular-tokens; defaultvärdet `'EEEE, LLLL dd'` fungerar som det är.
- Före/efter-exempel: ett minimalt legacy-snippet (innehållande `TYPES.SWITCH`, `$scope`-anrop) och motsvarande nya config som är identisk med `minimalValidConfig`-formen i `schema.test.ts`.
- Sista avsnitt: formatet är **inte** drop-in-kompatibelt; detta är migreringsvägen (ersätter "same shape"-påståendet — själva rad 5 i README rättas i Task 7).

Utöka README-sektionen "Breaking changes vs the original" med en mening som länkar guiden.

- [ ] **Step 5: Commit + PR**

Branch: `feature/config-validation` (starta med `/start-branch feature/config-validation`). Commit per steg 2-del och ett för guiden, t.ex. `Add strict zod validation for TileBoardConfig`, `Document migration from original TileBoard`. Push och öppna PR mot `main` enligt AGENTS.md. Effektmått från analysen: tester för ogiltiga/okända fält gröna; migrerad exempelconfig renderar i mockläge (verifieras manuellt i PR-beskrivningen med `npm run dev` + `?config=test`).

### Task 2: R3 — Säkerhetshärdning (P0)

**Files:**

- Modify: `.dockerignore`, `nginx.conf`, `src/components/Notifications.tsx`, `src/components/HeaderItem.tsx`, `src/components/Notifications.test.tsx`, `src/components/Header.test.tsx`, `README.md` (länk till SECURITY.md vid authToken-avsnittet)
- Create: `SECURITY.md`

**Interfaces:**

- Consumes: `parseHtmlToReact(html: string): React.ReactNode` från `src/utils/htmlParser.ts` (befintlig, används redan av CustomTile); `.gitignore:17-20` för exakt lista på personliga configs.
- Produces: `SECURITY.md` med hotmodell (skapad här, kompletteras med rapporteringsrutin i Task 8). Ingen signaturändring någon annanstans; OAuth-flödet i `src/ha/connection.ts` rörs inte.

- [ ] **Step 1: Skriv fallerande kontroller**

Lägg till tester (befintliga testfiler):

- `Notifications.test`: meddelande `<img src="x" onerror="alert(1)">` renderas utan `onerror`-attribut; `<script>alert(1)</script>säkert` renderar texten `säkert` utan script-element; säker HTML `<b>fet</b>` och `<a href="https://example.com">länk</a>` bevaras.
- `Header.test`: `custom_html` med `<b>Hi</b>` bevaras (befintligt test), `<script>` avlägsnas.
- `.dockerignore`-assert med node (som i dependabot-planen): de fyra sökvägarna från `.gitignore:17-20` finns som egna rader.

Run: `npm run test -- src/components/Notifications.test.tsx src/components/Header.test.tsx`
Expected: FAIL — `dangerouslySetInnerHTML` renderar `onerror`/`script` i dag; `.dockerignore`-asserten failar med saknade rader.

- [ ] **Step 2: Beroenden + `.dockerignore`**

Run: `npm audit --omit=dev`. Förväntas 0 (se Global Constraints). Vid >0 high: åtgärda med `npm update <paket>` (aldrig `npm audit fix --force`) och upprepa tills 0 eller dokumentera kvarstående fynd i `SECURITY.md`.

Lägg i `.dockerignore` exakt de fyra rader som `.gitignore:17-20` ignorerar:

```
public/config/reference_config.js
public/config/reference_config_react.js
public/config/garage.js
public/config/stugan.js
```

- [ ] **Step 3: HTML-rendering utan `dangerouslySetInnerHTML`**

I `Notifications.tsx:30` och `HeaderItem.tsx:30`: ersätt `dangerouslySetInnerHTML` med `{parseHtmlToReact(...)}` (befintlig sanitizer som avvisar farliga taggar/protokoll/`on*`-attribut). Ingen ändring i `htmlParser.ts` förväntas behövas.

- [ ] **Step 4: Headers i `nginx.conf` (report-only)**

Lägg följande **i varje** av de tre locations (`= /config/config.js`, `/config/`, `/`) — nginx ärver inte server-nivås `add_header` när location har egna rader. Exakt CSP-sträng (report-only-headern blockerar inget; syftet är observationsperiod):

```
add_header Content-Security-Policy-Report-Only "default-src 'self'; script-src 'self'; connect-src 'self' ws: wss: http: https:; img-src 'self' data: blob: http: https:; media-src 'self' blob: http: https:; frame-src http: https:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'";
add_header X-Content-Type-Options "nosniff";
add_header Referrer-Policy "no-referrer";
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()";
```

Motiv för de breda `connect-src`/`img-src`/`frame-src`: HA-serverns URL är användarvald, kameror/maps/HLS/iframe är konfigurationsstyrda. `script-src 'self'` kommer att rapportera `scripts`-configens externa JS under observationsperioden — avsiktligt; enforcing kräver separat beslut efter genomgång av rapporter (inte i den här planen).

Verifiera:

```bash
docker build -t tileboard:dev .
docker run -d --name tb -p 8080:80 tileboard:dev
curl -sI http://localhost:8080/ | grep -i content-security
curl -sI http://localhost:8080/config/config.js | grep -i content-security
curl -sI http://localhost:8080/assets/ | grep -i content-security
docker run --rm --entrypoint ls tileboard:dev /app/config
docker rm -f tb
```

Expected: CSP-Report-Only + övriga headers på alla tre sökvägar; `/app/config` innehåller `config.example.js`/`test.js` men **inte** `stugan.js`, `garage.js` eller `reference_config*.js`; `curl -s http://localhost:8080/?config=test | grep -o '<title>[^<]*'` visar ändå appen (report-only bryter inget).

- [ ] **Step 5: `SECURITY.md` med hotmodell**

Innehåll: (1) hotmodell — config.js är betrodd kod som körs med fulla rättigheter i webbläsaren; vem som kan skriva config.js äger dashboarden; `scripts` laddar godtycklig extern JS och ska bara peka på pålitliga källor. (2) Tokenvägledning — långlivad `authToken` i klartext i config.js: servera aldrig configmappen publikt, exponera inte dashboarden mot internet utan autentisering via omvänd proxy, och rotera token vid misstanke; OAuth (`hassTokens` i localStorage) är huvudvägen men token i localStorage innebär att XSS = tokenstöld, därför saneringen ovan. (3) Kända begränsningar — CSP är report-only tills vidare; ingen enforcing utan observationsgenomgång. Länka från README:s authToken-avsnitt.

- [ ] **Step 6: Grindar, commit, PR**

Run: `GATES` + `npm audit --omit=dev` + `grep -rn dangerouslySetInnerHTML src/` (förväntas 0 träffar).
Branch: `feature/security-hardening`. Commits: `Exclude personal configs from Docker image`, `Sanitize notification and header HTML`, `Add report-only CSP and security headers`, `Document threat model in SECURITY.md`. PR enligt AGENTS.md.

### Task 3: R1 — Release v0.1.0 (P0-grind, efter Task 1–2)

**Files:**

- Modify: `package.json`, `package-lock.json` (endast versionsfält), `.github/workflows/publish.yml`, `README.md` (installationsavsnitt)

**Interfaces:**

- Consumes: mergade Task 1–2 på `main`; befintlig `publish.yml` (GHCR vid tagg-push + GitHub Release via `softprops/action-gh-release`) och `ci.yml`.
- Produces: tagg `v0.1.0`, GitHub Release med zip-asset, verifierbar image `ghcr.io/burken-dev/tileboard:v0.1.0` (ägare härledd ur `git remote get-url origin` — bekräfta slug i steg 1 innan image-namn skrivs någonstans).

- [ ] **Step 1: Versionshöjning + workflow-skydd**

```bash
git remote get-url origin   # bekräfta ägar-slug, t.ex. burken-dev
npm version 0.1.0 --no-git-tag-version
```

I `publish.yml`, i `publish`-jobbet före "Build and push": tagg↔package-version-skydd — faila bygget om tagg ≠ `v${package.json.version}`:

```yaml
- name: Verify tag matches package version
  if: github.ref_type == 'tag'
  run: |
    PKG=$(node -p "require('./package.json').version")
    test "v${PKG}" = "${{ github.ref_name }}"
```

Zip-asset till releasen (före "Create GitHub Release", endast vid tagg):

```yaml
- name: Package release zip
  if: github.ref_type == 'tag'
  run: |
    (cd dist && zip -qr "../tileboard-${{ github.ref_name }}.zip" .)
```

och i `action-gh-release`: `files: tileboard-${{ github.ref_name }}.zip` (befintliga `generate_release_notes: true` behålls).

- [ ] **Step 2: README-installation som når ≤10 min**

Skriv om installationsavsnittet så huvudspåret är Docker-pull (befintlig `docker build` behålls som alternativ under egen rubrik):

```bash
docker pull ghcr.io/burken-dev/tileboard:v0.1.0
mkdir -p ./tileboard-config
cp config.example.js ./tileboard-config/config.js   # redigera serverUrl + authToken
docker run -d --name tileboard -p 80:80 -v "$PWD/tileboard-config:/config" ghcr.io/burken-dev/tileboard:v0.1.0
```

plus en mening som länkar migreringsguiden för den som kommer från originalet.

- [ ] **Step 3: Grindar + lokal docker-kontroll före PR**

Run: `GATES`, `docker build -t tileboard:dev .`, `docker run --rm -d --name tb -p 8080:80 tileboard:dev`, `curl -s http://localhost:8080/?config=test | head -c 200` (förväntas HTML med appens titel), `docker rm -f tb`.
Branch: `chore/release-0.1.0`. Commit: `Bump version to 0.1.0 and verify release packaging`. PR → merge.

- [ ] **Step 4: Släpp och verifiera (manuellt, efter merge)**

```bash
git checkout main && git pull
git tag v0.1.0 && git push origin v0.1.0
gh run watch $(gh run list --workflow publish.yml --limit 1 --json databaseId --jq '.[0].databaseId')
docker pull ghcr.io/burken-dev/tileboard:v0.1.0
```

Verifieringslista (allt ska passera innan tasken är klar; protokollera utfall i releasebeskrivningen):

1. Workflow grön; GitHub Release finns med zip-asset; image bakom `:v0.1.0` och `:latest`.
2. `docker run` med monterad example-config → dashboard laddar; `/?config=test` i imagen visar mockläget.
3. **Riktig OAuth-inloggning** mot en HA-instans (täcks inte av mock/testerna) — logga in, bekräfta entiteter, ladda om sidan utan att bli utloggad.
4. Tid-till-dashboard: ny användare/miljö som bara följer README når första sidvisningen på ≤10 min. Vid >10 min: förbättra README i en fix-PR innan fler steg i planen.

Vid fel efter tagg: rätta på ny branch och släpp `v0.1.1` — skriv aldrig om en publicerad tagg.

### Task 4: R5 — i18n-baslinje sv/en (P1, före a11y)

**Files:**

- Create: `src/i18n/translations.ts`, `src/i18n/translations.test.ts`
- Modify: `src/utils/locale.ts`, `src/utils/locale.test.ts`, `src/components/ScreensaverControls.tsx` (+ `.test.tsx`), `src/components/Notifications.tsx`, `src/components/ConfigError.tsx`, `src/components/ConfigNotFound.tsx`, `src/components/popups/GraphPopup.tsx`, `src/components/popups/AlarmPopup.tsx`, `src/components/tiles/LightTile.tsx`, `src/ha/connection.ts`, `src/main.tsx`

**Interfaces:**

- Consumes: `config.locale` (`TileBoardConfig.locale`, t.ex. `'sv-se'`) via `useAppStore((s) => s.config.locale)` — befintligt mönster i `DateDisplay.tsx`/`PhotoDate.tsx`.
- Produces:
  - `resolveUiLocale(locale?: string): 'sv' | 'en'` — `sv` om prefixet (före bindestreck, gemener) är `sv`, annars `en` (även för `undefined`/okänd).
  - `translate(locale: string | undefined, key: UiKey, params?: Record<string, string>): string` — slår upp via `resolveUiLocale`, ersätter `{nyckel}`-platshållare, okänd nyckel returnerar nyckeln själv.
  - `UiKey` är unionen av nycklarna nedan (samma mängd i `sv` och `en` — paritetstest).
  - `getDateLocale` i `src/utils/locale.ts` registreras även för `en` (date-fns `enUS`), så `locale: 'en'` ger engelska datum i stället för default.

Nycklar (engelsk text = dagens hårdkodade sträng; svensk text ska skrivas av implementeraren vid skapandet av filen):

| Nyckel | EN (nuvarande) | Hittas i |
|---|---|---|
| `screensaver.previous` / `.next` | Previous slide / Next slide | `ScreensaverControls.tsx:12,14` |
| `screensaver.play` / `.pause` | Play slideshow / Pause slideshow | `ScreensaverControls.tsx:13` |
| `screensaver.custom` | Custom action | `ScreensaverControls.tsx:15` |
| `notifications.clearAll` | Clear all | `Notifications.tsx:44` |
| `notifications.close` | Close | (Task 5, stängknapp) |
| `popup.close` | Close | (Task 5) |
| `config.errorTitle` | TileBoard config error | `ConfigError.tsx:8`, `ConfigNotFound.tsx:8` |
| `config.reload` | Reload | båda |
| `config.notFoundBody` | `Config {name}.js not found in /config. Check the ?config= URL parameter.` | `ConfigNotFound.tsx:9` |
| `connection.title` / `connection.error` | Connection / Connection error | `connection.ts:121-122` |
| `connection.pingFailed` / `.pingTitle` | Trying to reconnect / Ping unsuccessful | `connection.ts:170-173` |
| `connection.reconnected` / `.reconnectedTitle` | Reconnection successful / Reconnection | `connection.ts:182-185` |
| `js.error` / `js.failedScript` | JS error / Failed to load script | `main.tsx:17,56` |
| `graph.loading` | Loading history data... | `GraphPopup.tsx:45` |
| `alarm.enterCode` | Enter code | `AlarmPopup.tsx:41` |
| `light.color` | Color: | `LightTile.tsx:53` |
| `page.label` | `Page {n}` | (Task 5, sidmeny) |

- [ ] **Step 1: Fallerande tester**

`translations.test.ts`: nyckelparitet mellan `sv`/`en`; `resolveUiLocale('sv-se')==='sv'`, `('SV')==='sv'`, `('en')==='en'`, `(undefined)==='en'`, `('xx')==='en'`; `translate('sv-se','config.notFoundBody',{name:'config'})` innehåller `config.js` på svenska.
`locale.test.ts`: lägg till `getDateLocale('en')?.code` är definierad (`en-US`).
`Screensaver.controls.test.tsx`: befintliga engelska assertions oförändrade (default utan locale-prop), plus nytt fall: rendera med `locale="sv-se"` → aria-labels på svenska.

Run: `npm run test -- src/i18n src/utils/locale.test.ts src/components/Screensaver.controls.test.tsx`
Expected: FAIL (filer/funktioner saknas, `en` oregistrerat).

- [ ] **Step 2: Ordlista + hjælpare + datum-`en`**

Skapa `src/i18n/translations.ts` med tabellen ovan (sv + en, `{name}`/`{n}`-platshållare). I `src/utils/locale.ts`: importera `enUS` från `date-fns/locale`, lägg till `en: enUS` i `REGISTRY` (en rad, behåller befintlig kommentar-stil).

- [ ] **Step 3: Ersätt hårdkodade strängar**

Varje listad komponent byter till `translate(configLocale, …)`. `ScreensaverControls` är props-baserad och testas utan store: lägg till **valfri prop** `locale?: string` (default `undefined` → engelska) och låt anroparen i `Screensaver.tsx` skicka `config.locale` (en rad, där komponenten redan har store-åtkomst). Övriga komponenter läser `useAppStore((s) => s.config.locale)` direkt. `connection.ts`/`main.tsx` använder `getAppStore().config.locale` vid anropstillfället.

- [ ] **Step 4: Verifiera**

Run: `GATES` och grep-kontroll att ingen av tabellens EN-strängar återstår som literal i `src/components`, `src/ha/connection.ts`, `src/main.tsx`:

```bash
grep -rn "Previous slide\|Play slideshow\|Pause slideshow\|Next slide\|Custom action\|Clear all\|TileBoard config error\|Connection error\|Loading history data\|Enter code" src/components src/ha src/main.tsx
```

Expected: 0 träffar. Manuellt: `npm run dev`, öppna `?config=test` med respektive utan `locale: 'sv-se'` i testconfigen — svensk UI resp. engelsk UI, skärmsläckarknapparna byter label.
Branch: `feature/ui-i18n-baseline`. Commit: `Add Swedish/English UI translations`.

### Task 5: R4 — A11y-baslinje (P1)

**Files:**

- Modify: `src/tiles/actions.ts`, `src/components/Tile.tsx`, `src/components/PagesMenu.tsx`, `src/components/Notifications.tsx`, `src/components/popups/{Alarm,Camera,Datetime,DoorEntry,Graph,Iframe}Popup.tsx`, `styles/main.less`, berörda tester (`Tile.test.tsx`, `Pages.test.tsx`, popup-tester, `Notifications.test.tsx`)
- Create: `src/components/popups/usePopupBehavior.ts`, `src/components/popups/usePopupBehavior.test.tsx`

**Interfaces:**

- Consumes: `entityClick(item, entity)` (`src/tiles/actions.ts:6`), `translate` + nycklarna `popup.close`/`page.label`/`notifications.close` från Task 4.
- Produces:
  - `isClickableTile(item: TileConfig): boolean` i `src/tiles/actions.ts` — sann om `item.action` är funktion eller `item.type` finns i samma switchmängd som `entityClick` hanterar (switch, light, fan, input_boolean, lock, cover_toggle, vacuum, automation, script, scene, input_select, input_datetime, camera, camera_thumbnail, camera_stream, alarm, door_entry, popup_iframe, dimmer_switch, graph).
  - `usePopupBehavior(ref: RefObject<HTMLElement | null>, onClose: () => void): void` — vid mount: fokusera första fokuserbara elementet (eller containern), Escape anropar `onClose`, Tab cyklar inom containern; vid unmount: återställ fokus till elementet som hade fokus före mount.

- [ ] **Step 1: Fallerande tester**

- Tile (i `Tile.test.tsx`, befintligt store/fireEvent-mönster): klickbar tile renderas med `role="button"` och `tabIndex=0`; `fireEvent.keyDown(tile, {key:'Enter'})` och `{key:' '}` utlöser samma handling som klick (samma spy som befintliga klick-tester använder); ej klickbar tile (t.ex. `sensor` utan `action`) saknar `role`/`tabIndex`; tangenttryck på inre kontroll bubblar inte till tile (dispatcha keydown på inre element → ingen tile-hantering).
- PagesMenu: sidval är `<button type="button">` med aria-label (sidtitel eller `translate(…,'page.label',{n})`); `fireEvent.keyDown` Enter aktiverar via native button-beteende.
- Popup: öppen AlarmPopup stängs vid `fireEvent.keyDown(document, {key:'Escape'})` (befintligt `alarm.test.tsx`-mönster); Tab från sista fokuserbara elementet wrappar till första (via `usePopupBehavior.test.tsx` med minimal testkomponent).
- Notifications: stäng-X är `<button>` med aria-label `translate(…,'notifications.close')`; container har `role="status"`/`aria-live="polite"`.

Run: berörda testfiler. Expected: FAIL överlag (div-tiles utan roller/tangentbord, ingen Escape-hantering finns i dag).

- [ ] **Step 2: Tile + meny + notifikationer**

`Tile.tsx`: om `isClickableTile(item)` → `role="button" tabIndex={0}` och `onKeyDown`: returnera om `event.target !== event.currentTarget` (inre kontroller hanterar sig själva); `Enter` → `entityClick(item, entity)`; `Space` → `preventDefault()` + `entityClick`. Långtryck via tangentbord införs inte (medveten begränsning — klick-åtgärden är den primära). `MultiTile`-barn är vanliga `Tile`-komponenter och ärvs automatiskt.
`PagesMenu.tsx`: `div onClick` → `<button type="button" aria-current={index===activePage ? 'page' : undefined}` med aria-label enligt ovan; behåll klassen `pages-menu--item` (CSS återställer button-defaults i steg 4).
`Notifications.tsx`: stäng-`div` och "Clear all"-`div` → `<button type="button">`; containern får `aria-live="polite"`.

- [ ] **Step 3: Popup-beteende i alla sex popups**

Implementera `usePopupBehavior` enligt interfacet. Applicera i varje popup-komponent som har innehållskomponent (t.ex. `GraphPopupContent`): `ref` på yttercontainern, `onClose` = respektive store-close (`closeAlarm`, `closeCamera`, `closeDatetime`, `closeDoorEntry`, `closeIframe`, `closeGraph`). Stäng-X `div`:na i popuparna blir `<button type="button" aria-label={translate(…,'popup.close')}>` med bibehållna `*-popup-close`-klasser.

- [ ] **Step 4: Synlig fokus i CSS**

`styles/main.less`: ersätt `input[type=range]:focus { outline: none; }` (rad 2236–2238) med synlig fokusregel; lägg till `:focus-visible`-regel för `.item[role="button"]`, `.pages-menu--item` och popup-close-knappar (välj kontraststark färg som fungerar mot teman — t.ex. dubbelring `outline: 2px solid currentColor`). Återställ button-reset för de nya knapparna inuti befintliga klasser (bakgrund/border enligt omgivande stil). Ingen visuell regression: jämför mocklägets rendering före/efter i PR-beskrivningen (skärmbild).

- [ ] **Step 5: Verifiera**

Run: `GATES`. Manuell tangentbordsgnomgång av `?config=test` (`npm run dev`, Tab igenom tiles → sidmeny → öppna en popup → Escape → tillbaka): dokumentera resultatet i PR-beskrivningen. Kör Lighthouse a11y mot preview-servern (`npx lighthouse http://localhost:4173/?config=test --only-categories=accessibility`) och rapportera poäng/kritiska fel i PR-beskrivningen — **ingen ny devDependency, ingen CI-grind** i den här tasken (proportion: baslinje, inte full WCAG).
Branch: `feature/a11y-baseline`. Commits: `Make tiles and menu keyboard accessible`, `Add Escape and focus handling to popups`, `Show visible focus indicators`.

### Task 6: R6 — E2E-rökprov + storleksbudget (P1)

**Files:**

- Create: `playwright.config.ts`, `e2e/smoke.spec.ts`, `scripts/check-size.mjs`
- Modify: `package.json` (+ `@playwright/test` devDependency, script `test:e2e`), `package-lock.json`, `.github/workflows/ci.yml`

**Interfaces:**

- Consumes: produktionsbygge via `vite preview` på port 4173; mockläget `/?config=test` (ingen HA-anslutning); Task 5:s Escape-hantering i popups.
- Produces: `npm run test:e2e` (5 rökprov, se steg 2); `node scripts/check-size.mjs` som failar (exit 1, namnger fil) om total gzip för `dist/assets/*.js` resp. `*.css` överstiger budgetkonstanterna i scriptets topp. CI-jobb `e2e` i `ci.yml`.

- [ ] **Step 1: Installera Playwright + config (fallerar först)**

`npm i -D @playwright/test && npx playwright install chromium` lokalt. `playwright.config.ts`:

```ts
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://localhost:4173/?config=test',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
```

Endast Chromium (en webbläsare räcker för rökprovet; tablet-rendering verifieras manuellt).

- [ ] **Step 2: Skriv rökproven i `e2e/smoke.spec.ts`**

Fem tester mot `/?config=test`:

1. `loads the mock dashboard` — minst en `.item` synlig och titeltexten för förstasidans första tile (läs av stabil titeltext ur `public/config/test.js` — text framför klassantaganden).
2. `toggles a switch tile on click` — klicka en `switch`-tile ur mockläget; dess statustext/klass ändras (mocksimulatorn kör lokalt).
3. `opens graph popup and closes with Escape` — klicka en tile med historik (eller graf-tilen på core-sidan) → `.history-popup` synlig; `press('Escape')` → borta.
4. `shows screensaver controls` — `page.evaluate(() => (window as any).showScreensaver())` (automation-ingången i README) → skärmsläckare synlig med tre kontrollknappar; klick på ytan döljer den.
5. `still loads offline after reload` — `context.setOffline(true)`, `reload()` → dashboardens skal/texter synliga ändå (service workern i `public/sw.js`).

Run: `npm run test:e2e`. Expected: grönt lokalt. Om test 5 är opålitligt i CI-miljön: begränsa till första laddning + offline-varningstext — beslutet och skälet dokumenteras i testfilens kommentar, aldrig tyst borttaget test.

- [ ] **Step 3: Storleksbudget**

Mät först: `npm run build && ls -l dist/assets && gzip -c dist/assets/*.css | wc -c` (motsvarande för JS; analysens baseline 2026-12-20: main JS gzip 89,0 kB, CSS gzip 62,2 kB, totalt JS inkl. lazy chunks ≈ 390 kB). Skriv `scripts/check-size.mjs`: summerar gzip per kategori över `dist/assets/*.{js,css}`, jämför mot konstanter i filens topp satta till ** uppmätt baseline × 1,10** (avrundat uppåt), exit 1 med filnamn vid överskridande. Kör scriptet grönt mot dagens bygge.

CSS/MDI-trim ingår **endast** om budgeten failar vid baseline: undersök i så fall om `@mdi/font`-filerna kan begränsas till woff2 (det enda formatet moderna webbläsare laddar ned — ttf/eot är döda 1,31 MB i dist men kostar ingen nedladdning). Ingen subsetting av fonten i den här tasken (grafiska ikoner väljs dynamiskt ur config; subsetting kräver ikongranskning som egen uppgift).

- [ ] **Step 4: CI**

Lägg jobb `e2e` i `.github/workflows/ci.yml` efter `lint`: `actions/setup-node` 22 (samma som befintligt), `npm ci`, `npx playwright install --with-deps chromium`, `npm run test:e2e`, `node scripts/check-size.mjs` (webServer-bygget lämnar `dist/` på disk för scriptet). Lägg inte till i branch-skyddets obligatoriska checks utan eget beslut — notera i PR-beskrivningen.

- [ ] **Step 5: Grindar, commit, PR**

Run: `GATES && npm run test:e2e && node scripts/check-size.mjs`.
Branch: `feature/e2e-smoke`. Commits: `Add Playwright smoke tests for mock dashboard`, `Add bundle size budget check to CI`.

### Task 7: R7 — Positionering, icke-mål och scope-frysning (P1)

**Files:**

- Modify: `README.md` (endast)

**Interfaces:**

- Consumes: färdiga Task 1 (migreringsguide), Task 3 (versions-/installationsflöde), Task 4–5:s existens som bevis för baslinjepåståenden.
- Produces: README-avsnittet "Who TileBoard is for" (engelsk text — README är på engelska) direkt efter introt, samt rättade påståenden. CI-/kodytor orörda.

- [ ] **Step 1: Skriv scope-avsnittet**

Efter intro-paragraferna (rad 3–5), nytt avsnitt med innehållet (omformulerat till README-engelska av implementeraren):

- Målgrupp: tekniska hemmabrukare med väggtablet/kiosk; erfarenhet av JavaScript krävs för `config.js`.
- Icke-mål: ingen GUI-editor (använd Lovelace i Home Assistant för det), inget Lovelace-kort (C avvisad i analysen), ingen SSR/routing, ingen energidashboard, "parity" med original-TileBoard är fryst — gamla configs migreras med migreringsguiden, nya funktioner styrs av kiosk-scope nedan.
- Funktionsregel: nya tile-typer/funktioner kräver ett issue/beslut som påvisar kiosk-behov; kärnunderhåll (rättningar, validering, säkerhet, a11y) går före funktionsutbyggnad. Nya tile-typer kräver dessutom post i `public/config/test.js`, mock-entitet och rad i tilelistan (befintlig konvention, README rad 655–658).

- [ ] **Step 2: Rätta motstridiga påståenden**

- Rad 3: ta bort "minimum knowledge of javascript and html" → ersätt med kravet ovan (grundläggande JS).
- Rad 5: ta bort "same shape" och resoai-länken (404) → beskriv som React-rewrite med eget format, länka GitHub-forken (`CrilleBaba/TileBoard`) som historisk referens + migreringsguiden.
- Rad 603: ta bort resoai-wiki-länken (404-risk) → ersätt med forkens repo eller ta bort meningen.
- Rad 437–442 tilelistan: lägg till `'multi'` (React-specifik, saknar legacy-motsvarighet — markera med kort kommentar i listintroduktionen eller guiden, inte i kodblocket).

- [ ] **Step 3: Verifiera + PR**

Run: `grep -n resoai README.md` (förväntas 0 träffar), `grep -n "'multi'" README.md` (1 träff), `git diff --check`, `GATES` (docs-ändring men grindarna gäller före push).
Branch: `chore/readme-positioning`. Commit: `Document kiosk positioning and non-goals`.

### Task 8: R8 — Maintainer-beredskap (P2)

**Files:**

- Create: `CONTRIBUTING.md`, `.github/ISSUE_TEMPLATE/bug_report.md`, `.github/ISSUE_TEMPLATE/feature_request.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/adr/0001-react-rewrite-runtime-config.md`
- Modify: `SECURITY.md` (från Task 2: lägg till avsnitt "Reporting a vulnerability" — GitHub private vulnerability reporting, ingen privat e-postadress uppfinns), `README.md` (Contribution-avsnittet länkar CONTRIBUTING; behåll befintligt "Dependency maintenance"-innehåll oförändrat)

**Interfaces:**

- Consumes: `.github/dependabot.yml` + README-avsnittet om Dependabot (befinner sig redan — **verifiera existens, skapa inga dubbletter**); releaseflödet från Task 3; scope-regeln från Task 7.
- Produces: bidragsgivar-, säkerhets- och PR-processdokument; ADR 0001 som beslutslogg för rewrite/runtime-config (en ADR — inte ett ADR-system).

- [ ] **Step 1: CONTRIBUTING.md**

Innehåll: dev-setup (`npm ci`, `npm run dev`, `?config=test`); grindarna före push (fyra kommandon); GitHub Flow (branch-prefix, PR mot `main`, rebase, inga merge-commits); scope-regeln (länka README-avsnittet; nya tile-typer kräver testconfig + mock-entitet + tilelistrad); **release-checklista** destillerad ur Task 3:s faktiska körning: höj version (`npm version x.y.z --no-git-tag-version`) → grindar + `npm audit --omit=dev` → PR → tagg `vX.Y.Z` → bevaka publish-workflow → verifiera `docker pull` + OAuth mot riktig HA → tid-till-dashboard-kontroll. Avsluta med ärlig rad: projektet söker medunderhållare/granskare (avsnittet ändras av ägaren när någon anslutit sig — ingen påstådd person).

- [ ] **Step 2: Mallar**

`.github/ISSUE_TEMPLATE/bug_report.md`: steg för reproduktion, förväntad/faktiskt beteende, config-snippet (utan token!), `?config=test`-reproducerbart ja/nej.
`feature_request.md`: fält "Vilket kiosk-behov löser detta?", "Alternativ som prövats (inkl. Lovelace)?", motivering mot icke-målen i README.
`.github/PULL_REQUEST_TEMPLATE.md`: checklista — `lint/typecheck/test/build` körda; mock-config uppdaterad vid tile-ändring; skärmbild vid UI-ändring; ingen personlig config i committen.

- [ ] **Step 3: ADR 0001**

`docs/adr/0001-react-rewrite-runtime-config.md`, kortformat (Status/Kontext/Beslut/Konsekvenser): AngularJS-rewrite till React/TS/Vite; runtime-`config.js` med `window.CONFIG` + zod-validering (Task 1); funktionsexpansion fryst tills release/säkerhet/a11y/i18n-baslinjerna i den här planen är på plats; Lovelace-integration avvisad som huvudspår (analysens C). Datum 2026-12-20, status Godkänd.

- [ ] **Step 4: Verifiera**

Run: `git diff --check`, fil-existenskontroll för alla fem nya filer, `grep -n "CONTRIBUTING" README.md`, `GATES`.
Branch: `chore/maintainer-readiness`. Commit: `Add contributor and security process documentation`.

### Task 9: R9 — HA add-on/Ingress-experiment (P2-spike, separat branch)

**Files (experimentbranch `feature/ha-addon-spike`, mergas inte utan beslut):**

- Create: `addon/config.yaml`, `addon/Dockerfile`, `addon/run.sh`
- Create (landar ensam på `main` vid avslag): `docs/adr/0002-ha-addon-ingress.md`

**Interfaces:**

- Consumes: Docker-imagen från Task 3 (`ghcr.io/burken-dev/tileboard:v0.1.0`, nginx på port 80, configmount `/config`); HA add-on-format (config.yaml med `ingress: true`).
- Produces: beslutspost (Antag/Avvisa) mot stoppkriterierna nedan — inte mergningsbar produktkod utan explicit adopt-beslut i ADR:n.

- [ ] **Steg 1: Minimal add-on-skelett**

`addon/config.yaml`:

```yaml
name: TileBoard
slug: tileboard
version: "0.1.0"
arch: [aarch64, amd64, armv7]
ingress: true
ingress_port: 80
options:
  server_url: ""
  auth_token: ""
schema:
  server_url: str
  auth_token: password
```

`addon/Dockerfile`: `FROM ghcr.io/burken-dev/tileboard:v0.1.0`, installera `jq` (apken i nginx-alpine-imagen saknar det), kopiera `run.sh`, `ENTRYPOINT ["/run.sh"]` som exec:ar `nginx -g "daemon off;"` efter configgenerering.
`run.sh`: läs `/data/options.json` med jq; generera `/config/config.js` med `window.CONFIG = { serverUrl, authToken }` (JSON-säkert via jq-utdata); starta nginx. Portera den befintliga entrypointens seeding-logik vid behov (läs `docker-entrypoint.sh` först — återanvänd beteendet, skriv inte om det som går att kopiera).

- [ ] **Steg 2: Baseline-mätning (samma dag som steg 1)**

Mät Docker-baslinjen: tid från noll till första dashboard-rendering med enbart Task 3:s README på en fräsch HA-installation/motsvarande miljö. Anteckna tiden — den är jämförelsevärdet, inte magkänslan.

- [ ] **Steg 3: Installera + mät add-on-vägen**

Installera lokalt byggd add-on (`ha addons build` eller Supervisor UI med lokal mapp) på test-HA: tid till första rendering; fungerar ingress-routingen (relativa assets, websocket genom HA-proxy); fungerar auth — **beslutspunkt inom 2 dagar**: om ingress + OAuth inte fungerar utan långlivad token som enda väg, protokollera det som kostnad i ADR:n och väg det mot stoppkriteriet. (Appens `serverUrl` härleds till absolutt URL i `defaults.ts` — relativ ingress-sökväg är den sannolika friktionspunkten.)

- [ ] **Steg 4: Beslut mot stoppkriterierna → ADR 0002**

Skriv `docs/adr/0002-ha-addon-ingress.md` med uppmätta tider och beslut:

- **Stoppa/avvisa** om prototypen inte ger tydligt kortare tid-till-dashboard än Docker-baslinjen, **eller** om release/underhåll för add-onen bedöms kosta >2 veckors arbete per releasecykel.
- **Antag** endast om båda kriterierna passerar med marginal; då lyfts `addon/` in via egen PR från spike-branchen och versioneringen följer Task 3:s taggflöde.
- Vid avslag: landa endast ADR:n på `main` (docs-PR) och lämna spike-branchen overksam.

Tidsbox: 2 veckors maintainer-tid totalt för tasken; utan medhjälpare/granskare (Task 8:s realistiska utfall) skjuts starten upp tills kapacitet finns — det är analysens explicita villkor för R9.

## Self-Review

- **Täckning mot specen:** R1→Task 3, R2→Task 1, R3→Task 2, R4→Task 5, R5→Task 4, R6→Task 6, R7→Task 7, R8→Task 8, R9→Task 9. Findings F1/F2/F11 (validering/migrering/scope) i Task 1+7; F3/F12 (release/bussfaktor) i Task 3+8; F4/F5 i Task 5+4; F6/F8 i Task 2+6; F9/F10/F13 (dött original, konkurrens, teknikval) hanteras som scope-dokumentation i Task 7+8 (ADR 0001), inte som kod — korrekt enligt analysens dom att produkten är D+B, inte C eller GUI.
- **Medvetna avgränsningar (ej gap i planen, kräver egna beslut):** CSP enforcing efter report-only-observationsperiod; full WCAG/a11y-certifiering; flerspråkighet bortom sv/en; prestandamätning på fysisk lågpristablet (§10.7 i analysen — Task 6:s budget är proxy); användarintervjuer om P2-efterfrågan (§10.1 — görs efter v0.1.0, påverkar ev. v0.2-scope, inget task i den här planen); HACS/Marketplace-distribution.
- **Reviderad ordning:** Task-numreringen följer analysens R-nummer i varje titel men exekveringsordningen är R2 → R3 → R1-grind → R5 → R4 → R6 → R7 → R8 → R9, eftersom releasen måste följa P0-koden och a11y-etiketterna konsumerar Task 4:s ordlista.
- **Typkonsistens:** `validateConfig`/`ConfigResult` oförändrade (Task 1); `translate`/`resolveUiLocale` definierade i Task 4 och konsumerade i Task 5; `isClickableTile` ny i Task 5, ingen annan task refererar den; `usePopupBehavior`-signaturen stabil över alla sex popups. `getDateLocale` behåller signaturen.
- **Proportionskontroll:** Task 9 hålls isolerad som spike för att add-on-arbete inte ska svälla huvudplanen; Playwright begränsas till Chromium + 5 prov; axe/Lighthouse är manuell rapportering, ingen ny grind eller beroende. Ingen GUI, ingen Lovelace-rewrite, inga nya tile-typer någonstans i planen.
