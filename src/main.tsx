import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import ConfigError from './components/ConfigError';
import ConfigNotFound from './components/ConfigNotFound';
import { configName, loadConfig, loadConfigScript, loadScript } from './config/load';
import { translate } from './i18n/translations';
import { createAppStore, getAppStore } from './store';
import '@mdi/font/css/materialdesignicons.css';
import '../styles/main.less';
import '../styles/themes.less';
import '../styles/weather-icons.css';

function uiLocale(): string | undefined {
  try {
    return getAppStore().config.locale;
  } catch {
    return undefined;
  }
}

window.onerror = (error, file, line, col) => {
  try {
    getAppStore().addNotification({
      type: 'error',
      title: translate(uiLocale(), 'js.error'),
      message: [String(error), `File: ${file}`, `Line: ${line}:${col}`].join('<br>'),
      lifetime: 12,
      id: String(error),
    });
  } catch {
    // store not ready yet
  }
  window.dispatchEvent(new CustomEvent('tb-offline', { detail: 'Error — Reload' }));
};
window.onunhandledrejection = () => {
  window.dispatchEvent(new CustomEvent('tb-offline', { detail: 'Error — Reload' }));
};

async function start() {
  const name = configName();
  try {
    await loadConfigScript(name);
  } catch {
    window.dispatchEvent(new CustomEvent('tb-config-not-found'));
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <ConfigNotFound name={name} />
      </StrictMode>,
    );
    return;
  }

  const result = loadConfig();
  if (result.ok) {
    createAppStore(result.config);
    window.dispatchEvent(new CustomEvent('tb-server-url', { detail: result.config.serverUrl }));
    window.dispatchEvent(new CustomEvent('tb-ready'));
    for (const url of result.config.scripts ?? []) {
      try {
        await loadScript(url);
      } catch {
        getAppStore().addNotification({
          type: 'error',
          title: translate(uiLocale(), 'js.failedScript'),
          message: url,
          lifetime: 12,
        });
      }
    }
  } else {
    window.dispatchEvent(new CustomEvent('tb-config-error'));
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {result.ok ? (
        <App config={result.config} />
      ) : (
        <ConfigError
          errors={result.errors}
          // On validation failure the config script did load, so window.CONFIG
          // (and its locale) is available even though no validated store exists.
          locale={(window.CONFIG as { locale?: string } | undefined)?.locale}
        />
      )}
    </StrictMode>,
  );
}

start();