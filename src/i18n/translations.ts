export type UiLocale = 'sv' | 'en';

export type UiKey =
  | 'screensaver.previous'
  | 'screensaver.next'
  | 'screensaver.play'
  | 'screensaver.pause'
  | 'screensaver.custom'
  | 'notifications.clearAll'
  | 'notifications.close'
  | 'popup.close'
  | 'config.errorTitle'
  | 'config.reload'
  | 'config.notFoundBody'
  | 'connection.title'
  | 'connection.error'
  | 'connection.pingTitle'
  | 'connection.pingFailed'
  | 'connection.reconnectedTitle'
  | 'connection.reconnected'
  | 'js.error'
  | 'js.failedScript'
  | 'graph.loading'
  | 'alarm.enterCode'
  | 'light.color'
  | 'page.label';

export const TRANSLATIONS: Record<UiLocale, Record<UiKey, string>> = {
  en: {
    'screensaver.previous': 'Previous slide',
    'screensaver.next': 'Next slide',
    'screensaver.play': 'Play slideshow',
    'screensaver.pause': 'Pause slideshow',
    'screensaver.custom': 'Custom action',
    'notifications.clearAll': 'Clear all',
    'notifications.close': 'Close',
    'popup.close': 'Close',
    'config.errorTitle': 'TileBoard config error',
    'config.reload': 'Reload',
    'config.notFoundBody':
      'Config `{name}.js` not found in /config. Check the `?config=` URL parameter.',
    'connection.title': 'Connection',
    'connection.error': 'Connection error',
    'connection.pingTitle': 'Ping unsuccessful',
    'connection.pingFailed': 'Trying to reconnect',
    'connection.reconnectedTitle': 'Reconnection',
    'connection.reconnected': 'Reconnection successful',
    'js.error': 'JS error',
    'js.failedScript': 'Failed to load script',
    'graph.loading': 'Loading history data...',
    'alarm.enterCode': 'Enter code',
    'light.color': 'Color:',
    'page.label': 'Page {n}',
  },
  sv: {
    'screensaver.previous': 'Föregående bild',
    'screensaver.next': 'Nästa bild',
    'screensaver.play': 'Spela bildspel',
    'screensaver.pause': 'Pausa bildspel',
    'screensaver.custom': 'Anpassad åtgärd',
    'notifications.clearAll': 'Rensa alla',
    'notifications.close': 'Stäng',
    'popup.close': 'Stäng',
    'config.errorTitle': 'Konfigurationsfel',
    'config.reload': 'Ladda om',
    'config.notFoundBody':
      'Konfigurationsfilen `{name}.js` hittades inte i /config. Kontrollera URL-parametern `?config=`.',
    'connection.title': 'Anslutning',
    'connection.error': 'Anslutningsfel',
    'connection.pingTitle': 'Ping misslyckades',
    'connection.pingFailed': 'Försöker återansluta',
    'connection.reconnectedTitle': 'Återanslutning',
    'connection.reconnected': 'Återanslutning lyckades',
    'js.error': 'JS-fel',
    'js.failedScript': 'Det gick inte att ladda skriptet',
    'graph.loading': 'Läser in historikdata…',
    'alarm.enterCode': 'Ange kod',
    'light.color': 'Färg:',
    'page.label': 'Sida {n}',
  },
};

export function resolveUiLocale(locale?: string | null): UiLocale {
  if (!locale) return 'en';
  return locale.toLowerCase().split('-')[0] === 'sv' ? 'sv' : 'en';
}

export function translate(
  locale: string | undefined | null,
  key: UiKey,
  params?: Record<string, string>,
): string {
  const template = TRANSLATIONS[resolveUiLocale(locale)][key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? params[name] : match,
  );
}
