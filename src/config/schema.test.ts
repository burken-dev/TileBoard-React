import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateConfig } from './schema';

const minimalValidConfig = {
  serverUrl: 'http://localhost:8123',
  pages: [
    {
      groups: [
        {
          items: [
            {
              type: 'switch' as const,
              id: 'switch.test',
              position: [0, 0],
            },
          ],
        },
      ],
    },
  ],
};

describe('validateConfig', () => {
  it('accepts minimal valid config', () => {
    const result = validateConfig(minimalValidConfig);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.serverUrl).toBe('http://localhost:8123');
      expect(result.config.pages).toHaveLength(1);
    }
  });

  it('rejects missing serverUrl', () => {
    const config: Record<string, unknown> = { ...minimalValidConfig };
    delete config.serverUrl;
    const result = validateConfig(config);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes('serverUrl'))).toBe(true);
    }
  });

  it('rejects invalid tile type', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'bogus',
                  id: 'switch.test',
                  position: [0, 0],
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(
        result.errors.some((e) => e.includes('pages[0].groups[0].items[0].type')),
      ).toBe(true);
      expect(result.errors.some((e) => e.includes('bogus'))).toBe(true);
    }
  });

  it('accepts function values for states', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'switch' as const,
                  id: 'switch.test',
                  position: [0, 0],
                  states: () => 'x',
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
  });

  it('accepts function values for title', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'switch' as const,
                  id: 'switch.test',
                  position: [0, 0],
                  title: () => 'Dynamic Title',
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
  });

  it('rejects empty pages array', () => {
    const config = { ...minimalValidConfig, pages: [] };
    const result = validateConfig(config);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes('pages'))).toBe(true);
    }
  });

  it('rejects missing tile position', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'switch' as const,
                  id: 'switch.test',
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.includes('position'))).toBe(true);
    }
  });

  it('rejects invalid position tuple', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'switch' as const,
                  id: 'switch.test',
                  position: [0],
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(false);
  });

  it('accepts the new optional config keys', () => {
    const config = {
      ...minimalValidConfig,
      autoReloadInterval: 3600,
      scripts: ['https://cdn.example.com/lib.js'],
      locale: 'sv-se',
      screensaver: {
        timeout: 180,
        slideCacheBust: 300,
        slides: [{ bg: 'a.jpg' }],
      },
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.autoReloadInterval).toBe(3600);
      expect(result.config.scripts).toEqual(['https://cdn.example.com/lib.js']);
      expect(result.config.locale).toBe('sv-se');
    }
  });

  it('accepts empty object id', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'switch' as const,
                  id: {},
                  position: [0, 0],
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
  });

  it('accepts a multi tile with items and autorotate', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'multi' as const,
                  id: 'main',
                  position: [0, 0],
                  autorotate: 5000,
                  items: [
                    { type: 'switch' as const, id: 'switch.test', position: [0, 0], key: 'a' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
  });

  it('accepts multi children without position (runtime clones with [0, 0])', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'multi' as const,
                  id: 'main',
                  position: [0, 0],
                  items: [{ type: 'switch' as const, id: 'switch.test' }],
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
  });

  it('warns on unknown top-level key while preserving it', () => {
    const config = { ...minimalValidConfig, serverURLl: 'http://x' };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warnings.some((w) => w.includes('serverURLl'))).toBe(true);
      expect((result.config as unknown as Record<string, unknown>).serverURLl).toBe('http://x');
    }
  });

  it('warns on unknown tile key with full path', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                { type: 'switch' as const, id: 'switch.test', position: [0, 0], widht: 2 },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(
        result.warnings.some(
          (w) => w.includes('pages[0].groups[0].items[0].widht'),
        ),
      ).toBe(true);
    }
  });

  it('accepts function values for page layout fields', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          tileSize: () => 120,
          tileMargin: () => 8,
          groupMarginCss: () => '10px',
          groups: minimalValidConfig.pages[0].groups,
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warnings).toEqual([]);
    }
  });

  it('requires id on layout.camera while allowing omitted position', () => {
    const missingId = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'door_entry' as const,
                  id: {},
                  position: [0, 0],
                  layout: {
                    camera: { type: 'camera' as const },
                    tiles: [],
                  },
                },
              ],
            },
          ],
        },
      ],
    };
    const bad = validateConfig(missingId);
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.some((e) => e.includes('layout.camera.id'))).toBe(true);
    }

    const withId = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'door_entry' as const,
                  id: {},
                  position: [0, 0],
                  layout: {
                    camera: { type: 'camera' as const, id: 'camera.front' },
                    tiles: [],
                  },
                },
              ],
            },
          ],
        },
      ],
    };
    const ok = validateConfig(withId);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.warnings).toEqual([]);
    }
  });

  it('warns on legacy useHvacMode key on climate tiles without rejecting config', () => {
    const config = {
      ...minimalValidConfig,
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'climate' as const,
                  id: 'climate.living_room',
                  position: [0, 0],
                  useHvacMode: true,
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warnings.some((w) => w.includes('useHvacMode'))).toBe(true);
    }
  });

  it('rejects wrong scalar types', () => {
    for (const [patch, field] of [
      [{ tileSize: '150' }, 'tileSize'],
      [{ timeFormat: 13 }, 'timeFormat'],
      [{ transition: 'spin' }, 'transition'],
      [{ menuPosition: 'top' }, 'menuPosition'],
    ] as const) {
      const result = validateConfig({ ...minimalValidConfig, ...patch });
      expect(result.ok, field).toBe(false);
      if (!result.ok) {
        expect(result.errors.some((e) => e.includes(field)), field).toBe(true);
      }
    }
  });

  it('accepts function values for action, onReady and event action', () => {
    const config = {
      ...minimalValidConfig,
      onReady: () => {},
      events: [{ command: 'ping', action: () => {} }],
      pages: [
        {
          groups: [
            {
              items: [
                {
                  type: 'switch' as const,
                  id: 'switch.test',
                  position: [0, 0],
                  action: () => {},
                },
              ],
            },
          ],
        },
      ],
    };
    const result = validateConfig(config);
    expect(result.ok).toBe(true);
  });

  it('accepts shipped example and test configs with zero warnings', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const windowStub = { location: { origin: 'http://localhost:5173', hostname: 'localhost' } };
    for (const name of ['test.js', 'config.example.js']) {
      const source = readFileSync(resolve(here, `../../public/config/${name}`), 'utf8');
      const raw = new Function('window', 'location', `${source}\n;return CONFIG;`)(
        windowStub,
        windowStub.location,
      );
      const result = validateConfig(raw);
      expect(result.ok, name).toBe(true);
      if (result.ok) expect(result.warnings, name).toEqual([]);
      if (!result.ok) expect(result.errors, name).toEqual([]);
    }
  });
});