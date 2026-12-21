import type { CSSProperties } from 'react';
import { z } from 'zod';
import type { GraphStyleObject } from '../utils/graph';
import type {
  ConfigFunction,
  EventConfig,
  GraphConfig,
  GroupConfig,
  HaEntity,
  HeaderConfig,
  HeaderItemConfig,
  HistoryConfig,
  MockConfig,
  PageConfig,
  ScreensaverButtonConfig,
  ScreensaverConfig,
  SlideConfig,
  SliderConfig,
  TileBoardConfig,
  TileConfig,
} from './types';

export const TILE_TYPES = [
  'device_tracker',
  'script',
  'automation',
  'sensor',
  'sensor_icon',
  'switch',
  'lock',
  'cover',
  'cover_toggle',
  'fan',
  'input_boolean',
  'light',
  'text_list',
  'input_number',
  'input_select',
  'input_datetime',
  'camera',
  'camera_thumbnail',
  'camera_stream',
  'scene',
  'slider',
  'iframe',
  'door_entry',
  'weather',
  'climate',
  'media_player',
  'custom',
  'alarm',
  'weather_list',
  'vacuum',
  'popup_iframe',
  'dimmer_switch',
  'gauge',
  'graph',
  'image',
  'multi',
] as const;

const isFunction = (v: unknown): boolean => typeof v === 'function';
const fn = <T>(check: (v: unknown) => v is T) => z.custom<T>(check);
const anyFn = fn<ConfigFunction>((v): v is ConfigFunction => isFunction(v));
const field = <T>(inner: z.ZodType<T>) =>
  z.union([inner, fn<ConfigFunction<T>>((v): v is ConfigFunction<T> => isFunction(v))]);
const strRecord = z.record(z.string(), z.string());
const unknownRecord = z.record(z.string(), z.unknown());
const cssObject = fn<CSSProperties>(
  (v): v is CSSProperties => typeof v === 'object' && v !== null && !Array.isArray(v),
);

function buildConfigSchema(strict: boolean): z.ZodType<TileBoardConfig> {
  const obj = <T extends z.ZodRawShape>(shape: T) =>
    strict ? z.strictObject(shape) : z.looseObject(shape);

  const entitySchema: z.ZodType<HaEntity> = obj({
    entity_id: z.string(),
    state: z.string(),
    attributes: unknownRecord,
    last_changed: z.string().optional(),
    last_updated: z.string().optional(),
  });

  const mockSchema: z.ZodType<MockConfig> = obj({
    entities: z.array(entitySchema),
    interval: z.number().optional(),
  });

  const sliderSchema: z.ZodType<SliderConfig> = obj({
    title: field(z.string()).optional(),
    field: field(z.string()).optional(),
    min: field(z.number()).optional(),
    max: field(z.number()).optional(),
    step: field(z.number()).optional(),
    value: field(z.number()).optional(),
    formatValue: fn<NonNullable<SliderConfig['formatValue']>>(
      (v): v is NonNullable<SliderConfig['formatValue']> => isFunction(v),
    ).optional(),
    request: field(
      obj({
        type: z.string().optional(),
        domain: z.string(),
        service: z.string(),
        field: z.string().optional(),
      }),
    ).optional(),
  });

  const historySchema: z.ZodType<HistoryConfig> = obj({
    entity: field(z.union([z.string(), z.array(z.string())])).optional(),
    offset: field(z.number()).optional(),
    options: field(unknownRecord).optional(),
    styles: field(cssObject).optional(),
    classes: field(z.string()).optional(),
  });

  const graphSchema: z.ZodType<GraphConfig> = obj({
    offset: field(z.number()).optional(),
    options: field(unknownRecord).optional(),
    data: fn<NonNullable<GraphConfig['data']>>(
      (v): v is NonNullable<GraphConfig['data']> => isFunction(v),
    ).optional(),
    style: field<string | GraphStyleObject>(
      z.union([z.string(), unknownRecord as z.ZodType<GraphStyleObject>]),
    ).optional(),
  });

  const headerItemSchema: z.ZodType<HeaderItemConfig> = obj({
    type: z.enum(['time', 'date', 'datetime', 'weather', 'custom_html', 'photo_date']),
    format: field(z.string()).optional(),
    dateFormat: field(z.string()).optional(),
    styles: field(cssObject).optional(),
    html: field(z.string()).optional(),
    icon: field(z.string()).optional(),
    icons: z
      .union([
        strRecord,
        fn<NonNullable<HeaderItemConfig['icons']>>(
          (v): v is NonNullable<HeaderItemConfig['icons']> => isFunction(v),
        ),
      ])
      .optional(),
    iconImage: field(z.string()).optional(),
    fields: z.record(z.string(), field(z.unknown())).optional(),
    hidden: field(z.boolean()).optional(),
  });

  const headerSchema: z.ZodType<HeaderConfig> = obj({
    styles: field(cssObject).optional(),
    left: z.array(headerItemSchema).optional(),
    right: z.array(headerItemSchema).optional(),
  });

  const slideSchema: z.ZodType<SlideConfig> = obj({
    bg: field(z.string()),
    styles: field(cssObject).optional(),
    leftTop: z.array(headerItemSchema).optional(),
    leftBottom: z.array(headerItemSchema).optional(),
    rightTop: z.array(headerItemSchema).optional(),
    rightBottom: z.array(headerItemSchema).optional(),
  });

  const screensaverButtonSchema: z.ZodType<ScreensaverButtonConfig> = obj({
    type: z.enum(['previous', 'play_pause', 'next']).optional(),
    icon: z.string().optional(),
    action: fn<NonNullable<ScreensaverButtonConfig['action']>>(
      (v): v is NonNullable<ScreensaverButtonConfig['action']> => isFunction(v),
    ).optional(),
    enabled: z.boolean().optional(),
  });

  const screensaverSchema: z.ZodType<ScreensaverConfig> = obj({
    timeout: field(z.number()),
    slidesTimeout: field(z.number()).optional(),
    slideCacheBust: field(z.number()).optional(),
    ambient_backdrop: field(z.boolean()).optional(),
    styles: field(cssObject).optional(),
    leftTop: z.array(headerItemSchema).optional(),
    leftBottom: z.array(headerItemSchema).optional(),
    rightTop: z.array(headerItemSchema).optional(),
    rightBottom: z.array(headerItemSchema).optional(),
    slides: z.array(slideSchema),
    buttons: z.array(screensaverButtonSchema).optional(),
    buttonsPosition: z.enum(['bottom-center', 'bottom-left', 'bottom-right']).optional(),
  });

  const eventSchema: z.ZodType<EventConfig> = obj({
    command: z.string(),
    action: fn<EventConfig['action']>((v): v is EventConfig['action'] => isFunction(v)),
  });

  const tileIdSchema = z.union([
    z.string(),
    unknownRecord as unknown as z.ZodType<HaEntity>,
  ]);
  const tilePositionSchema = z.tuple([z.number(), z.number()]);

  function tileShape(nested: boolean) {
    return {
      type: z.enum(TILE_TYPES, {
        error: (ctx) => `invalid tile type "${String(ctx.input)}"`,
      }),
      id: nested ? tileIdSchema.optional() : tileIdSchema,
      position: nested ? tilePositionSchema.optional() : tilePositionSchema,
      title: field(z.string()).optional(),
      subtitle: field(z.string()).optional(),
      width: field(z.number()).optional(),
      height: field(z.number()).optional(),
      state: z.union([field(z.string()), z.literal(false)]).optional(),
      states: z
        .union([strRecord, fn<ConfigFunction<string>>((v): v is ConfigFunction<string> => isFunction(v))])
        .optional(),
      icon: field(z.string()).optional(),
      icons: z
        .union([strRecord, fn<ConfigFunction<string>>((v): v is ConfigFunction<string> => isFunction(v))])
        .optional(),
      bg: field(z.string()).optional(),
      bgSuffix: field(z.string()).optional(),
      bgOpacity: field(z.number()).optional(),
      bgSize: field(z.string()).optional(),
      theme: z.enum(TILE_TYPES).optional(),
      slides: z.array(obj({ bg: field(z.string()) })).optional(),
      slidesDelay: field(z.number()).optional(),
      action: anyFn.optional(),
      secondaryAction: anyFn.optional(),
      actionPlus: anyFn.optional(),
      actionMinus: anyFn.optional(),
      hidden: field(z.boolean()).optional(),
      dateTitle: field(z.string()).optional(),
      iconTitle: field(z.string()).optional(),
      primaryTitle: field(z.string()).optional(),
      secondaryTitle: field(z.string()).optional(),
      classes: z.array(z.string()).optional(),
      customStyles: z
        .union([
          unknownRecord,
          fn<ConfigFunction<Record<string, unknown>>>(
            (v): v is ConfigFunction<Record<string, unknown>> => isFunction(v),
          ),
        ])
        .optional(),
      history: historySchema.optional(),
      graph: graphSchema.optional(),
      value: field(z.union([z.string(), z.number()])).optional(),
      unit: field(z.string()).optional(),
      filter: fn<NonNullable<TileConfig['filter']>>(
        (v): v is NonNullable<TileConfig['filter']> => isFunction(v),
      ).optional(),
      slider: sliderSchema.optional(),
      sliders: z.array(sliderSchema).optional(),
      bottom: field(z.boolean()).optional(),
      colorpicker: field(z.boolean()).optional(),
      hideSource: field(z.boolean()).optional(),
      hideMuteButton: field(z.boolean()).optional(),
      refresh: field(z.number()).optional(),
      fullscreen: nestedTileSchema.optional(),
      objFit: field(z.string()).optional(),
      bufferLength: field(z.number()).optional(),
      map: field(z.enum(['google', 'mapbox', 'yandex'])).optional(),
      zoomLevels: field(z.array(z.number())).optional(),
      hideEntityPicture: field(z.boolean()).optional(),
      list: z.array(z.record(z.string(), field(z.unknown()))).optional(),
      hideHeader: field(z.boolean()).optional(),
      fields: z.record(z.string(), field(z.unknown())).optional(),
      iconImage: field(z.string()).optional(),
      url: field(z.string()).optional(),
      iframeStyles: field(cssObject).optional(),
      iframeClasses: field(z.union([z.string(), z.array(z.string())])).optional(),
      settings: z.record(z.string(), field(z.unknown())).optional(),
      customHtml: field(z.string()).optional(),
      entities: z.array(z.string()).optional(),
      layout: obj({
        camera: positionOptionalTileSchema,
        tiles: z.array(tileSchema),
        page: pageSchema.optional(),
      }).optional(),
      loading: z.boolean().optional(),
      controlsEnabled: z.boolean().optional(),
      items: z.array(positionOptionalTileSchema).optional(),
      autorotate: field(z.number()).optional(),
      fallback: z.boolean().optional(),
      key: z.string().optional(),
    };
  }

  // Fullscreen overlay tiles may omit id/position: CameraPopup inherits them via getFullscreenEntity.
  const tileSchema: z.ZodType<TileConfig> = z.lazy(
    () => obj(tileShape(false)) as unknown as z.ZodType<TileConfig>,
  );
  const nestedTileSchema: z.ZodType<TileConfig> = z.lazy(
    () => obj(tileShape(true)) as unknown as z.ZodType<TileConfig>,
  );
  // Multi-tile children (clones with [0, 0]) and layout.camera (DoorEntryPopup) require id,
  // while position is optional/unused at runtime.
  const positionOptionalTileSchema: z.ZodType<TileConfig> = z.lazy(
    () =>
      obj({
        ...tileShape(false),
        position: tilePositionSchema.optional(),
      }) as unknown as z.ZodType<TileConfig>,
  );

  const groupSchema: z.ZodType<GroupConfig> = obj({
    title: field(z.string()).optional(),
    width: field(z.number()).optional(),
    height: field(z.number()).optional(),
    groupMarginCss: field(z.string()).optional(),
    hidden: field(z.boolean()).optional(),
    items: z.array(tileSchema),
  });

  const pageSchema: z.ZodType<PageConfig> = obj({
    title: z.string().optional(),
    id: z.string().optional(),
    bg: field(z.string()).optional(),
    bgSuffix: field(z.string()).optional(),
    icon: field(z.string()).optional(),
    tileSize: field(z.number()).optional(),
    tileMargin: field(z.number()).optional(),
    groupMarginCss: field(z.string()).optional(),
    hidden: field(z.boolean()).optional(),
    customClasses: z.union([z.string(), z.array(z.string())]).optional(),
    header: headerSchema.optional(),
    groups: z.array(groupSchema),
  });

  return obj({
    serverUrl: z.string(),
    wsUrl: z.string().optional(),
    authToken: z.union([z.string(), z.null()]).optional(),
    customTheme: z.union([z.string(), z.array(z.string()), z.null()]).optional(),
    customClasses: z.union([z.string(), z.array(z.string())]).optional(),
    transition: z.enum(['animated', 'animated_gpu', 'simple']).optional(),
    tileSize: z.number().optional(),
    tileMargin: z.number().optional(),
    entitySize: z.enum(['small', 'normal', 'big']).optional(),
    groupMarginCss: z.string().optional(),
    pingConnection: z.boolean().optional(),
    debug: z.boolean().optional(),
    timeFormat: z.union([z.literal(12), z.literal(24)]).optional(),
    googleApiKey: z.union([z.string(), z.null()]).optional(),
    mapboxToken: z.union([z.string(), z.null()]).optional(),
    mapboxStyle: z.union([z.string(), z.null()]).optional(),
    mock: mockSchema.optional(),
    menuPosition: z.enum(['left', 'bottom']).optional(),
    hideScrollbar: z.boolean().optional(),
    groupsAlign: z.enum(['horizontally', 'vertically']).optional(),
    displayMode: z.enum(['fixed', 'scale']).optional(),
    notiesPosition: z.enum(['left', 'right']).optional(),
    ignoreErrors: z.boolean().optional(),
    rememberLastPage: z.boolean().optional(),
    autoReloadInterval: z.number().optional(),
    scripts: z.array(z.string()).optional(),
    locale: z.string().optional(),
    doorEntryTimeout: z.number().optional(),
    clockStyles: cssObject.optional(),
    onReady: fn<NonNullable<TileBoardConfig['onReady']>>(
      (v): v is NonNullable<TileBoardConfig['onReady']> => isFunction(v),
    ).optional(),
    pages: z.array(pageSchema).min(1),
    events: z.array(eventSchema).optional(),
    screensaver: screensaverSchema.optional(),
    header: headerSchema.optional(),
  });
}

const looseConfigSchema = buildConfigSchema(false);
const strictConfigSchema = buildConfigSchema(true);

export type ConfigResult =
  | { ok: true; config: TileBoardConfig; warnings: string[] }
  | { ok: false; errors: string[] };

function formatPath(issue: z.ZodIssue): string {
  return issue.path
    .map((part, index) =>
      typeof part === 'number' ? `[${part}]` : `${index === 0 ? '' : '.'}${String(part)}`,
    )
    .join('');
}

function collectUnrecognizedWarnings(issues: z.ZodIssue[], out: Set<string>): void {
  for (const issue of issues) {
    if (issue.code === 'unrecognized_keys') {
      const prefix = formatPath(issue);
      for (const key of issue.keys) {
        out.add(`${prefix ? `${prefix}.` : ''}${key}: Unrecognized key`);
      }
    } else if (issue.code === 'invalid_union' && 'errors' in issue && Array.isArray(issue.errors)) {
      for (const branch of issue.errors) {
        if (Array.isArray(branch)) collectUnrecognizedWarnings(branch as z.ZodIssue[], out);
      }
    }
  }
}

export function validateConfig(raw: unknown): ConfigResult {
  const loose = looseConfigSchema.safeParse(raw);
  if (!loose.success) {
    return {
      ok: false,
      errors: loose.error.issues.map((issue) => `${formatPath(issue)}: ${issue.message}`),
    };
  }
  const strict = strictConfigSchema.safeParse(raw);
  const warnings = new Set<string>();
  if (!strict.success) {
    collectUnrecognizedWarnings(strict.error.issues, warnings);
  }
  return { ok: true, config: loose.data, warnings: Array.from(warnings) };
}
