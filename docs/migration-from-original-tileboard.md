# Migrating a config from the original TileBoard

TileBoard-React uses a new configuration format. It is **not** drop-in compatible
with configs written for the original AngularJS TileBoard, but migrating is
mechanical: global constants become string literals, and the legacy `$scope`/`api`
function context becomes the `this` (FunctionContext) provided by the app.

## Constants become string literals

| Legacy | New |
|---|---|
| `TYPES.SWITCH` (and every other `TYPES.<X>`) | the lowercase tile type string, e.g. `'switch'` (all 36 values are listed under "Tile types" in the README) |
| `CUSTOM_THEMES.HOMEKIT` | `'homekit'` (also `'transparent'`, `'material'`, `'win95'`, `'winphone'`, `'mobile'`, `'compact'`, `'fresh-air'`, `'white-paper'`) |
| `TRANSITIONS.ANIMATED` / `TRANSITIONS.ANIMATED_GPU` / `TRANSITIONS.SIMPLE` | `transition: 'animated'` / `'animated_gpu'` / `'simple'` |
| `DISPLAY_MODES.FIXED` / `DISPLAY_MODES.SCALE` | `displayMode: 'fixed'` / `'scale'` |

## Function context: `$scope` and `api` are gone

Config functions run with a FunctionContext as `this`. The legacy globals map as follows:

| Legacy | New |
|---|---|
| `$scope` (entity states) | `this.states` |
| `api.callService(domain, service, data)` | `this.callService(domain, service, data)` |
| `api.sendMessage(data)` | `this.sendMessage(data)` |
| page switches via `$scope` | `this.openPage(index)` |

Available on `this`: `states`, `parseFieldValue`, `callService`, `sendMessage`,
`openPage`, `setDisplayMode`, `toggleDisplayMode`, `addNotification`, `memo`,
`uiState`, `setUiState`, plus screensaver slide info (`slide`, `slideIndex`,
`slideCount`). See `FunctionContext` in `src/config/types.ts`.

Field references such as `'&sensor.living_room.state'` and `'@attributes.unit_of_measurement'`
work unchanged.

## Date formats use date-fns tokens

Header `date`/`datetime` items take date-fns format tokens instead of Angular
tokens. The default `'EEEE, LLLL dd'` works as-is; exotic legacy patterns may need
token-by-token adjustment.

## Legacy keys to remove

Known fields are type-checked on load, while unrecognized keys (such as leftover
legacy keys with no React counterpart) log console warnings and show a
dismissible warning notification. Remove them cleanly when migrating:

| Legacy key | Found on | Action |
|---|---|---|
| `useHvacMode` | `climate` tiles | Delete — the React climate tile shows the mode selector when the entity exposes `hvac_modes` attributes; the legacy key has no effect |

If startup shows a config warning notification (or a config error for a wrong
value type or missing required field), check the named key and path and
remove or replace it as above.

## Example

Before (legacy):

```js
var CONFIG = {
  serverUrl: 'http://localhost:8123',
  customTheme: CUSTOM_THEMES.HOMEKIT,
  transition: TRANSITIONS.ANIMATED,
  pages: [{
    groups: [{
      items: [{
        type: TYPES.SWITCH,
        id: 'switch.living_room',
        position: [0, 0],
        title: function () { return $scope['switch.living_room'].state; },
        action: function () { api.callService('switch', 'toggle', { entity_id: 'switch.living_room' }); },
      }],
    }],
  }],
};
```

After (TileBoard-React):

```js
var CONFIG = {
  serverUrl: 'http://localhost:8123',
  customTheme: 'homekit',
  transition: 'animated',
  pages: [{
    groups: [{
      items: [{
        type: 'switch',
        id: 'switch.living_room',
        position: [0, 0],
        title: function () { return this.states['switch.living_room'].state; },
        action: function () { this.callService('switch', 'toggle', { entity_id: 'switch.living_room' }); },
      }],
    }],
  }],
};
```

Known fields are type-checked when loaded: missing required fields or wrong
value types stop loading with a config error naming the exact field path, while
unrecognized keys (e.g. `pages[0].groups[0].items[0].widht: Unrecognized key`)
surface as console warnings and a dismissible warning notification so your
dashboard still loads. Fix the named field and reload.
