# TileBoard

This is a highly customizable dashboard for Home Assistant, built for a wall tablet or kiosk display. Editing and adding functionality requires basic JavaScript knowledge — the whole dashboard is defined in a `config.js` file.

This repository is a React + TypeScript rewrite of the original AngularJS TileBoard. Tile types and behaviors were ported, but the configuration format is new: plain string literals replace the legacy global constants, and configs are not drop-in compatible. See [docs/migration-from-original-tileboard.md](docs/migration-from-original-tileboard.md) for migrating an old config.

## Who TileBoard is for

TileBoard-React is built **primarily for the author's own wall-mounted tablets and kiosks**, and shared openly as a **wall tablet / kiosk dashboard for technical users**: people comfortable writing a JavaScript config file who want exact control over layout, multiple dashboards, camera streams, a screensaver with slides, and an offline-capable shell that runs unattended on a tablet.

**Non-goals** (deliberate):

* No GUI editor. If you want click-to-build dashboards, use Home Assistant's built-in Lovelace dashboards instead.
* No Lovelace custom card or panel — TileBoard is a standalone app.
* No SSR, routing framework, or energy dashboard.
* "Parity" with the original TileBoard is frozen. The original repository is gone (a maintained fork is linked below); migrating an old config with the migration guide replaces parity as the compatibility story.

New tile types or features need a demonstrated kiosk need (open an issue describing it first). Core maintenance — fixes, validation, security, accessibility — takes priority over feature growth. A new tile type must also land with an entry in the mock test config (`public/config/test.js`), a mock entity, and a row in the tile list below.

## Links

* [Original TileBoard (fork)](https://github.com/CrilleBaba/TileBoard)

## Screenshots

![screen](./public/images/screenshots/default.png)
![screen](./public/images/screenshots/transparent.png)
![screen](./public/images/screenshots/homekit.jpg)

## How to use

Docker (below) is the recommended way to run TileBoard. If you prefer static hosting, build the app (`npm install && npm run build`) or unpack a release zip and serve `dist/` from the web root (`/`) of any static HTTP server (nginx, Caddy, etc.); the app expects to be served at `/` because `/config/`, `/sw.js`, and `/assets/` are root-relative.

For development against a local Home Assistant instance run `npm run dev` and open the printed URL.

## Docker

A Docker image is provided. It builds the app and serves the static files with nginx on port `80`.

Quick start with the published image (from v0.1.0):

```sh
docker pull ghcr.io/burken-dev/tileboard:v0.1.0
mkdir -p ./tileboard-config
docker run -d --name tileboard -p 80:80 -v "$PWD/tileboard-config:/app/config" ghcr.io/burken-dev/tileboard:v0.1.0
# First start seeds config.example.js into the volume; copy it, then edit serverUrl + authToken:
cp ./tileboard-config/config.example.js ./tileboard-config/config.js
```

Then open `http://<your-host>/` (refresh if it opened before the config existed). Coming from the original TileBoard? Follow
[docs/migration-from-original-tileboard.md](docs/migration-from-original-tileboard.md).

Alternatively, build the image yourself:

```sh
docker build -t tileboard .
docker run -d \
  -p 8080:80 \
  -v /path/to/config:/app/config \
  --name tileboard \
  tileboard
```

Then open `http://localhost:8080`.

If you previously mounted single files (at `/usr/share/nginx/html/config.js` and `/usr/share/nginx/html/styles/custom.css`), put those files into a mounted `config/` folder instead.

The image seeds default files into the `config/` volume on startup (only files that don't already exist): `config.example.js`, the `manifest.webmanifest`, and example backgrounds in `images/`. Mount your own `config/` folder to customize:

* `config/config.js` — your dashboard configuration. Copy from the seeded `config/config.example.js` as a starting point.
* `config/styles/custom.css` — your custom CSS, loaded at runtime (see *Custom CSS Styles* below). Create this file in your mounted folder to enable custom styles.
* `config/images/` — any additional images your config references (reference them as `config/images/...`). Example backgrounds are seeded by default.
* `config/manifest.webmanifest` — the PWA manifest.

Everything else under the served root is bundled and should not be overridden.

## Configuration

TileBoard is configured with a `config.js` file that sets the global `window.CONFIG`. It is loaded at runtime, so editing it does not require a rebuild.

* **Development:** copy `public/config/config.example.js` to `public/config/config.js`
* **Deployed build:** copy `dist/config/config.example.js` to `dist/config/config.js` (before or after `npm run build`)
* **Docker:** mount your own `config/` folder at `/app/config` (see the Docker section)

To run multiple dashboards, add a `?config=<name>` query parameter to the URL and it loads
`/config/<name>.js` instead of the default `config.js`. For example, `/?config=garage`
loads `config/garage.js` (it must set `window.CONFIG` like the example file). A missing
file shows a "config not found" error with a reload button.

Every field is optional unless noted. The full config object:

```js
var CONFIG = {
   /* customTheme: specify a custom theme for your dashboard.
    * Valid options: null, 'transparent', 'material', 'mobile', 'compact',
    * 'homekit', 'winphone', 'win95', 'fresh-air', 'white-paper',
    * or a custom theme you have created. Array supported.
    */
   customTheme: null,
   /* transition: The transition effect used between pages.
    * Valid options: 'animated', 'animated_gpu', 'simple'
    */
   transition: 'animated',
   /* tileSize: The default size (in pixels) of a tile */
   tileSize: 100,
   /* tileMargin: The default margin (in pixels) between tiles */
   tileMargin: 10,
   /* entitySize: Enum size of tile's content ('small', 'normal', 'big') */
   entitySize: 'normal',
   /* groupMarginCss: CSS margin statement to override the default margin for groups */
   groupMarginCss: '20px 40px',
   /* serverUrl: The URL to your HomeAssistant server */
   serverUrl: 'http://hassio.local:8123',
   /* authToken: Optional long-lived token that you can create in your HomeAssistant.
    * Stored in plaintext in this file — see SECURITY.md for the threat model.
     * Only recommended when TileBoard is not exposed to the internet.
    */
   authToken: null,
   /* pingConnection: Set to false to disable pinging of the websocket connection.
    * Otherwise, a ping will be sent every five seconds, and if a response is not
    * received in 3 seconds, a reconnect will be attempted. Defaults to true.
    */
   pingConnection: true,
   /* debug: Toggle for extra debugging information (state changes, entities). */
   debug: false,
   /* timeFormat: 12 for AM/PM marker, 24 for 24 hour time (default) */
   timeFormat: 24,
   /* autoReloadInterval: seconds between full page reloads (0/absent = never) */
   autoReloadInterval: 3600,
   /* scripts: extra scripts to load after the config, before the app renders */
   scripts: ['https://cdn.jsdelivr.net/npm/...'],
   /* locale: date-fns locale name, e.g. 'sv-se'. Defaults to English. */
   locale: 'sv-se',

   /* googleApiKey: Required if you use device tracker tiles with Google Maps.
    * https://developers.google.com/maps/documentation/maps-static/usage-and-billing
    */
   googleApiKey: null,
   /* mapboxToken: Required if you use device tracker tiles with Mapbox.
    * https://www.mapbox.com/account/access-tokens/
    */
   mapboxToken: null,
   /* mapboxStyle: Style URL to change the mapbox style for device tracker tiles.
    * Format: mapbox://styles/username/style-id. Defaults to mapbox/streets-v11.
    */
   mapboxStyle: null,
   /* menuPosition: 'left' (default) or 'bottom' */
   menuPosition: 'left',
   /* hideScrollbar: Hide the horizontal scrollbar */
   hideScrollbar: false,
   /* groupsAlign: Align groups 'horizontally' (default) or 'vertically' */
   groupsAlign: 'horizontally',
   /* displayMode: 'fixed' (default) keeps tile sizes and scrolls on small
    * screens; 'scale' shrinks whole pages to fit (never enlarges).
    * Switch at runtime with window.setDisplayMode/toggleDisplayMode or
    * this.setDisplayMode/toggleDisplayMode in tile actions.
    */
   displayMode: 'fixed',

   /* Called when connected to the API and the state has been fetched.
    * Can be called multiple times in case of reconnecting.
    */
   onReady: function () {},

   /* pages: A list of page objects. See documentation on Pages below */
   pages: [],
   /* events: A list of events. See documentation on Events below */
   events: [],
   /* screensaver: A digital picture frame with a clock. Appears when
    * the dashboard has been idle. (optional)
    */
   screensaver: {
     /* timeout: Idle time (in seconds) before the screensaver will show */
     timeout: 300,
     /* slidesTimeout: Amount of time (in seconds) to show each slide */
     slidesTimeout: 10,
     /* slideCacheBust: seconds. Append a rolling cache-bust query to slide bg urls
      * so same-name image files are re-fetched. (optional) */
     slideCacheBust: 300,
     styles: { fontSize: '40px' },
     /* corner items for the static screensaver content */
     leftBottom: [{ type: 'datetime' }],
     /* slides: Array of slide objects (bg + optional corner items) */
     slides: [
       { bg: 'images/bg1.jpeg' },
       { bg: 'images/bg2.png' },
       { bg: 'images/bg3.jpg' }
     ],
     /* buttons: control-bar buttons. Omit to show Previous/Play-Pause/Next.
      * Custom buttons need `icon` (an mdi class) and `action`; the action's
      * `this` is the config FunctionContext and it receives one argument
      * `{ bg, index, total }` (current slide URL, 0-based index, slide count). */
     buttons: [
       { type: 'previous' },
       { type: 'play_pause' },
       { type: 'next' },
       {
         icon: 'mdi-lightbulb-off-outline',
         action: function (ctx) {
           this.callService('light', 'turn_off', { entity_id: 'light.kitchen' });
           fetch('/api/whatever?image=' + encodeURIComponent(ctx.bg));
         },
       },
     ],
     /* buttonsPosition: where the bar sits: 'bottom-center' (default), 'bottom-left', 'bottom-right' */
     buttonsPosition: 'bottom-center',
   },

   /* header: object of header. Will be applied globally. (optional) */
   header: {
      styles: { padding: '30px 130px 0', fontSize: '28px' },
      left: [{ type: 'datetime', dateFormat: 'EEEE, LLLL dd' }],
      right: [{ type: 'custom_html', html: 'Welcome to the <b>TileBoard</b>' }]
   },
   /* notiesPosition: position of the toast notifications: 'left' or 'right' (default) */
   notiesPosition: 'right',
   /* ignoreErrors: suppress connection error toasts and unknown-entity warnings */
   ignoreErrors: false,
   /* doorEntryTimeout: seconds before the door entry popup closes automatically */
   doorEntryTimeout: 60,
}
```

Screensaver corner items accept `{ type: 'photo_date' }` to show the EXIF capture date
(`DateTimeOriginal`) of the current slide. It lazy-loads `exifreader`, so it only ships
when used. Format via `format` (date-fns tokens, default `dd MMMM yyyy`); the configured
`locale` is applied.

Screensaver controls: `buttons` configures the control bar (Previous / Play-Pause /
Next plus custom buttons with an mdi `icon` and an `action`). Built-in `previous` /
`play_pause` / `next` buttons get fixed behavior and default icons; set `enabled: false`
to hide one. Custom buttons run with the config `FunctionContext` as `this` and receive
`{ bg, index, total }` — the current slide's cache-busted URL, its 0-based index, and
the slide count. While the screensaver is active, any config function can also read
`this.slide`, `this.slideIndex`, and `this.slideCount`. `buttonsPosition` moves the bar
(`bottom-center` default, `bottom-left`, `bottom-right`). Setting `buttons: []` hides the
control bar entirely.

### Pages

Page object can have the following fields:

```js
{
  /* title: The page title (not currently used) */
  title: 'Page title',
  /* bg: Link to the background image */
  bg: 'images/bg1.jpg',
  /* icon: Page icon for the side menu */
  icon: 'mdi-home-outline',
  /* header: object of header for the current page (replaces the global one) */
  header: { /* same shape as the global header */ },
  /* tileSize: Override the global tileSize value for the current page (optional) */
  tileSize: 100,
  /* groupMarginCss: Override global groupMarginCss for the current page (optional) */
  groupMarginCss: '20px 40px',
  /* hidden: hide page (optional). Boolean or function returning a boolean. */
  hidden: false,
  /* groups: A list of tile groups. See documentation on Tile Groups below */
  groups: []
}
```

### Tile Groups

We divide tiles (cells) into groups on every page. Group object can have the following fields:

```js
{
  /* title: Title to display above the group */
  title: 'Group title',
  /* width: Number of tiles horizontally (optional, can be calculated automatically) */
  width: 3,
  /* height: Number of tiles vertically (optional, can be calculated automatically) */
  height: 4,
  /* groupMarginCss: Override default margin of tiles for the current group (optional) */
  groupMarginCss: '20px 40px',
  /* hidden: hide group (optional). Boolean or function returning a boolean. */
  hidden: false,
  /* items: A list of Tile objects. See documentation on Tiles below */
  items: [],
}
```

### Tiles

Tile object. [Click here for some real-life examples](TILE_EXAMPLES.md)

Most value settings across the tile, page, group, header, and screensaver configs
accept either a static value or a function `(item, entity) => value` that is
resolved at render time with the current entity state (so values can react to
state changes). This includes fields like `title`, `subtitle`, `width`, `height`,
`bg`, `bgSize`, `bgOpacity`, `icon`, `value`, `unit`, `refresh`, `bottom`,
`colorpicker`, `hideSource`, and so on. The functions are called with the same
context described under *Function context* below.

A small set of keys keep their own fixed signatures and are never auto-resolved:
`action`, `secondaryAction`, `actionPlus`, `actionMinus`, `filter`, `states`,
`icons`, and `slider.formatValue` (these take explicit arguments).

```js
{
  /* position: The x,y position of the tile inside the group */
  position: [1, 0],
  /* type: The type of a tile. Valid types are listed below */
  type: 'device_tracker',
  /* id: The entity_id of the device from HomeAssistant (e.g. switch.xyz),
   * or an object literal with static fields for tiles without an entity
   */
  id: 'device_tracker.google_maps_228',
  // OPTIONAL
  /* title: Title for the entity. Uses the friendly_name from HomeAssistant
   * if not specified. Can be a string, a field string, or a function.
   */
  title: 'Tile title',
  /* subtitle: A subtitle to display on the tile */
  subtitle: 'Tile subtitle',
  /* width: How many tiles wide this tile should be (default=1) */
  width: 2,
  /* height: How many tiles tall this tile should be (default=1) */
  height: 2,
  /* states: Map a state from HomeAssistant to a different value to display. */
  states: { on: 'Enabled', off: 'Disabled' },
  states: function (item, entity) { return entity.state; },
  /* state: Set a custom state for the tile. Set to false to disable the state element. */
  state: 'Working',
  state: function (item, entity) { return entity.state; },
  /* icons: Map states to icons (object or function). Any material design icon
   * from https://materialdesignicons.com/ works.
   */
  icons: { on: 'mdi-volume-high', off: 'mdi-volume-off' },
  icons: function (item, entity) { return entity.attributes.icon; },
  /* icon: Set a static icon for a tile */
  icon: 'mdi-phone',
  /* bg: Link to a background image for the tile. @ and & prefixes explained below. */
  bg: '@attributes.entity_picture',
  /* bgSuffix: Same as bg, but with the serverUrl included */
  bgSuffix: '@attributes.entity_picture',
  /* bgOpacity: A decimal between 0 and 1 for the background opacity */
  bgOpacity: 0.5,
  /* slides: A list of slide images to use for the background (max 3) */
  slides: [{}, { bg: 'images/slide.jpg' }],
  /* action: Define a custom action on click, overriding the default for the type.
   * Called with (item, entity).
   */
  action: function (item, entity) { window.openPage(0); },
  /* secondaryAction: Define a custom secondary action (on long press, ~600 ms). */
  secondaryAction: function (item, entity) {},
  /* hidden: hide tile (optional). Boolean or function returning a boolean. */
  hidden: false,
  /* classes: A list of classes to append to the tile element (e.g. '-compact'). */
  classes: ['-compact'],
  /* customStyles: Additional styles, as an object or a function(item, entity)
   * returning an object.
   */
  customStyles: { 'background-color': '#FF0000' },
  customStyles: function (item, entity) { return { 'background-color': '#FF0000' }; },
  /* history: If present, a history chart popup opens on long press. */
  history: {
     entity: 'sensor.temperature', // Entity ID or array of IDs. Default: the tile's own id
     offset: 24 * 3600 * 1000 * 5, // Start point of the history counting from now. Default: one day
     options: { elements: { point: { radius: 3 } } }, // Chart.js options
     styles: { border: '1px solid red' }, // Styles for the popup container
     classes: '-my-class', // Classes for the popup container
  },
  /* type: 'graph' **/
  graph: {
     offset: 24 * 3600 * 1000, // Range shown in the tile. Default: history.offset or one day
     options: { elements: { point: { radius: 0 } } }, // Chart.js options for the tile
     data: function (item, entity) { return { datasets: [...], yAxes: {} }; }, // Custom data; skips history fetch
  },
  /* Clicking a graph tile opens the graph popup. Configure its (wider) range via
     history.offset; entity via history.entity. */
  /*** TILE SPECIFIC SETTINGS ***/
  /** type: 'sensor' **/
  value: '&sensor.bathroom_temp.state', // Override the sensor value
  unit: 'kWh', // Override the unit of measurement
  filter: function (value) { return value; }, // Filter/format the value
  /** type: 'device_tracker' **/
  slidesDelay: 2, // Delay before slide animation starts
  map: 'google', // Map provider: 'google', 'mapbox' or 'yandex'
  zoomLevels: [9, 13], // Zoom levels of the map slides
  hideEntityPicture: false, // Hide the entity picture slide
  /** type: 'text_list' **/
  list: [{ title: 'Kitchen temp', icon: 'mdi-home', value: '&sensor.kitchen_temp.state' }],
  /** type: 'media_player' **/
  hideSource: false, // Hide the source selector
  /** type: 'slider' **/
  filter: function (value) { return value; },
  bottom: true, // Put the slider at the bottom
  slider: {}, // Slider config, see below
  /** type: 'camera', 'camera_thumbnail', 'camera_stream' **/
  bgSize: 'cover',
  filter: function (url) { return url; }, // Filter the camera URL
  fullscreen: {}, // Object of type 'camera'/'camera_thumbnail' for fullscreen view
  refresh: 5000, // Refresh interval in ms (number or function)
  /** type: 'light' **/
  sliders: [{}], // List of slider objects, see below
  colorpicker: true, // Show the color picker (needs the rgb_color attribute)
  /** type: 'popup_iframe' / 'iframe' **/
  url: 'https://example.com', // String or function(item, entity)
  iframeStyles: {}, // Styles for the popup iframe container
  iframeClasses: [], // Classes for the popup iframe container
  refresh: 5000, // Reload interval for 'iframe' tiles (number or function)
  /** type: 'dimmer_switch' **/
  actionPlus: function (item, entity) {}, // Called with context on the plus button
  actionMinus: function (item, entity) {}, // Called with context on the minus button
  /** type: 'weather' / 'weather_list' **/
  fields: {}, // Object mapping available fields and their values, see below
  list: [], // Rows for 'weather_list'
  /** type: 'gauge' **/
  value: function (item, entity) { return entity.state; },
  settings: {
     size: 200, // Defaults to 50% of the smaller tile dimension
     type: 'full', // 'full', 'semi' or 'arch'
     min: 0,
     max: 25000,
     cap: 'round', // 'round' or 'butt'
     thick: 8,
     label: 'My Gauge',
     append: '@attributes.unit_of_measurement',
     prepend: '$',
     duration: 1500,
     thresholds: { 0: { color: 'green' }, 80: { color: 'red' } },
     labelOnly: false,
     foregroundColor: 'rgba(0, 150, 136, 1)',
     backgroundColor: 'rgba(0, 0, 0, 0.1)',
     fractionSize: 0
  },
  /** type: 'alarm' **/
  /* the alarm popup keypad sends arm/disarm service calls to
   * alarm_control_panel automatically; a code is included when the entity
   * exposes a code_format attribute and a code was entered */
}
```

### Function context

Every anonymous function in a tile/config is called with a context (`this`) that exposes:

```js
{
   states: {}, // list of current entity states
   parseFieldValue: Function, // the @/& template parser
   callService: Function, // (domain, service, data) -> Promise; call a HA service
   sendMessage: Function, // (data) -> Promise; send a raw websocket message
   openPage: Function, // (index) -> void; switch to a page
   setDisplayMode: Function, // ('fixed'|'scale') -> void; switch display mode
   toggleDisplayMode: Function, // () -> void; flip fixed <-> scale
   memo: Function, // (key, ttlSeconds, fn) -> value; memoizes fn() for ttlSeconds
   uiState: Function, // (key) -> value; read a page-level UI state value
   setUiState: Function, // (key, value) -> void; set a value and re-render affected tiles
}
```

Note: the legacy `api` service and `$scope` are gone — use `callService` instead of `api.callService`.

### Tile types

The `type` field accepts the following string literals:

```js
'device_tracker', 'script', 'automation', 'sensor', 'sensor_icon', 'switch', 'lock',
'cover', 'cover_toggle', 'fan', 'input_boolean', 'light', 'text_list', 'input_number',
'input_select', 'input_datetime', 'camera', 'camera_thumbnail', 'camera_stream', 'scene',
'slider', 'iframe', 'door_entry', 'weather', 'climate', 'media_player', 'custom', 'alarm',
'weather_list', 'vacuum', 'popup_iframe', 'dimmer_switch', 'gauge', 'graph', 'image',
'multi' // React-specific: rotates between child tiles in `items`
```

### Slider config (used for 'slider' tiles and 'light'.sliders)

```js
{
   title: "Color temp",
   field: "color_temp", // attribute to read
   max: 588,
   min: 153,
   step: 15,
   request: {
      type: "call_service",
      domain: "light",
      service: "turn_on",
      field: "color_temp"
   }
}
```

### Supported weather fields

```js
fields: {
   summary: '&sensor.dark_sky_summary.state',
   temperature: '&sensor.dark_sky_temperature.state',
   temperatureUnit: '&sensor.dark_sky_temperature.attributes.unit_of_measurement',
   highTemperature: '&sensor.dark_sky_daytime_high_temperature.state',
   highTemperatureUnit: '&sensor.dark_sky_daytime_high_temperature.attributes.unit_of_measurement',
   lowTemperature: '&sensor.dark_sky_overnight_low_temperature.state',
   lowTemperatureUnit: '&sensor.dark_sky_overnight_low_temperature.attributes.unit_of_measurement',
   windSpeed: '&sensor.dark_sky_wind_speed.state',
   windSpeedUnit: '&sensor.dark_sky_wind_speed.attributes.unit_of_measurement',
   humidity: '&sensor.dark_sky_humidity.state',
   humidityUnit: '&sensor.dark_sky_humidity.attributes.unit_of_measurement',
   list: [ // array of strings, rendered as extra lines
      'Feels like ' + '&sensor.dark_sky_apparent_temperature.state'
         + '&sensor.dark_sky_apparent_temperature.attributes.unit_of_measurement',
   ]
}
```

### @/& Prefixes

As you may notice we use `@`/`&` prefixes to get a value inside objects (entities).

* `@` is relative to the current entity: `@attributes.friendly_name`, `@state`
* `&` is global and requires at least three dot-separated segments: `&sensor.kitchen_temp.state`, `&sensor.kitchen_temp.attributes.unit_of_measurement`

Template syntax is covered by the examples above and in `public/config/config.example.js`.

### Events

Events can be fired from Home Assistant to control TileBoard. Useful for automation to do things like opening a camera view if it detects motion, or turning the screen off on a tablet at night or when everyone leaves.

Events in HomeAssistant must be fired with `tileboard` as the event type, and a `command` included in the event data.

```js
events: [
    {
      /* command: The command sent from Home Assistant */
      command: 'screen_off',
      /* action: Function to execute when the command is received.
       * The argument contains the full event_data from HomeAssistant.
       */
      action: function (e) {
        window.hideScreensaver();
      },
    },
    {
      command: 'open_page',
      action: function (e) {
        window.openPage(e.page);
      }
    }
  ],
```

Example to fire an event in a [Home Assistant automation](https://www.home-assistant.io/docs/automation/). The page number is determined by the order of the pages in your CONFIG file, the first one is `0`:

```yaml
- alias: aquarium_ok
  initial_state: true
  trigger:
    platform: state
    entity_id: binary_sensor.seneye_param_status
    from: 'on'
    to: 'off'
  action:
    - event: tileboard
      event_data:
        page: 0
        command: 'open_page'
```

### Notifications

TileBoard has built-in support for toast notification popups in the lower corner. To set them up, add the following to `events` in `CONFIG`:

```js
{
   command: 'notify',
   action: function (e) {
      /* the event data maps directly to a notification:
       * { id, type, title, message, icon, lifetime } */
      this.addNotification(e);
   }
}
```

Example to fire a notification in a Home Assistant automation. This example fires a persistent red notification when a specific `binary_sensor` state changes from `on` to `off`:

```yaml
- alias: PC2_offline
  trigger:
    platform: state
    entity_id: binary_sensor.pc2
    from: 'on'
    to: 'off'
  action:
    - event: tileboard
      event_data:
        command: 'notify'
        id: 'PC2'
        icon: 'mdi-desktop-tower'
        type: 'error'
        title: 'Status - PC2'
        message: 'PC2 is offline, restart the left computer (big one)'
```

`id`: Notification ID. Sending multiple notifications with the same `id` overwrite each other (and reset the lifetime timer).

`type`: One of `error`, `info`, `success`, `warning`.

`lifetime`: Length of time (in seconds) for the notification to persist before automatically dismissing. Leave it out for persistent messages.

### Globals for automations

* `window.openPage(index)` — switch to the page at `index`
* `window.showScreensaver()` — force the screensaver on
* `window.hideScreensaver()` — force the screensaver off
* `window.setDisplayMode(mode)` — set display mode to `'fixed'` or `'scale'`
* `window.toggleDisplayMode()` — flip between `fixed` and `scale`

## Custom CSS Styles

Several classes are added to each tile depending on the type of tile and state. Custom CSS styles can be applied by creating a `custom.css` file. It is loaded at runtime from `/config/styles/custom.css`, so no rebuild is needed:

* **Development:** place it at `public/config/styles/custom.css`
* **Deployed build:** place it at `dist/config/styles/custom.css`
* **Docker:** place it inside your mounted `config/styles/` folder

The body also carries `-theme-{name}` classes and layout classes (`-menu-left`, `-groups-align-horizontally`, ...) for styling.

## Themes

All legacy themes are supported via `customTheme`: `transparent`, `material`, `win95`, `winphone`, `mobile`, `compact`, `homekit`, `fresh-air`, `white-paper`. Multiple themes can be combined by using an array.

## Tablet and mobile configuration

For tablet configuration use the `'compact'` theme and reduce padding. On narrow screens the same config reflows; the mock config's "Layout torture" page shows the extremes.

## Breaking changes vs the original

* String literals replace the legacy global constants (`TYPES.SWITCH` → `'switch'`, `CUSTOM_THEMES.HOMEKIT` → `'homekit'`, `TRANSITIONS.ANIMATED` → `'animated'`, ...).
* Function context has changed: no `$scope`, no `api`; use `callService(domain, service, data)`, `sendMessage(data)`, `parseFieldValue(value)`, `states`, `openPage(index)`.
* `window.openPage`, `window.showScreensaver`, `window.hideScreensaver`, `window.setDisplayMode`, `window.toggleDisplayMode` are the supported automation entry points.
* The `date` header item format uses date-fns tokens (the documented default `'EEEE, LLLL dd'` works as-is; exotic Angular tokens may need adjustment).

Step-by-step migration from an original TileBoard config: see [docs/migration-from-original-tileboard.md](docs/migration-from-original-tileboard.md). Configs are validated on load: wrong value types or missing required fields stop loading and show the exact field path, while unrecognized keys (such as leftover legacy keys) log console warnings and show a dismissible warning notification without crashing the dashboard.

## Contribution

Please feel free to post an issue or pull request and we will sort it out. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the pre-push gates, scope rules, and the release checklist. Security issues go through GitHub private vulnerability reporting — see [SECURITY.md](SECURITY.md).

### Dependency maintenance

- Dependabot checks npm, Docker base images, and GitHub Actions weekly.
- Patch/minor updates auto-merge after required CI; major updates need manual review.
- Security updates follow the same semver rule.
- Before tagging `v*`, review `npm outdated` and pending major PRs, run `npm audit --omit=dev`, resolve or document high/critical findings, and run lint, typecheck, tests, and build.

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Test config

For developing tile types and layouts, a test configuration ships at
`public/config/test.js` covering every tile type across four pages with varied
group sizes, alignment, and tile sizes. It runs in **mock mode**: instead of
connecting to Home Assistant, `?config=test` seeds the app with synthetic
entities matching the HA websocket shape and simulates live updates
(`mock.interval` ms between ticks). Tapping tiles mutates the mock state locally
(switches toggle, lights dim, media players play/pause), so behavior can be
tested without a server.

Run it with:

```bash
npm run dev
# open http://localhost:5173/?config=test
```

Pages:

- **Core tiles** — switches, lights, climate, covers, fans, sensors, inputs, alarm, gauge, custom.
- **Media & lists** — media_player, text_list, weather, weather_list, image.
- **Network & cameras** — camera, camera_thumbnail, camera_stream, device_tracker, iframe, popup_iframe, door_entry.
- **Layout torture** — varied tile sizes, a compact weather tile, narrow and sparse groups for overflow/scrollbar testing.

Adding a tile type: add the tile to `test.js` and any new entity to
`mock.entities`. `npm run test` fails if a tile type in `src/config/schema.ts`
is not present in the test config, or if a config tile references an entity id
that is not in the mock data.

## License

MIT License
