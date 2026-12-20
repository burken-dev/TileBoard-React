import type { ScreensaverButtonConfig, ScreensaverConfig } from '../config/types';
import { translate } from '../i18n/translations';

function buttonIcon(button: ScreensaverButtonConfig, paused: boolean): string {
  if (button.type === 'play_pause') return paused ? 'mdi-play' : 'mdi-pause';
  if (button.icon) return button.icon;
  if (button.type === 'previous') return 'mdi-skip-previous';
  if (button.type === 'next') return 'mdi-skip-next';
  return 'mdi-circle';
}

function buttonLabel(
  button: ScreensaverButtonConfig,
  paused: boolean,
  locale?: string,
): string {
  if (button.type === 'previous') return translate(locale, 'screensaver.previous');
  if (button.type === 'play_pause')
    return translate(locale, paused ? 'screensaver.play' : 'screensaver.pause');
  if (button.type === 'next') return translate(locale, 'screensaver.next');
  return button.icon ?? translate(locale, 'screensaver.custom');
}

export default function ScreensaverControls({
  buttons,
  position,
  paused,
  onAction,
  locale,
}: {
  buttons: ScreensaverButtonConfig[];
  position: NonNullable<ScreensaverConfig['buttonsPosition']>;
  paused: boolean;
  onAction: (button: ScreensaverButtonConfig) => void;
  locale?: string;
}) {
  const visible = buttons.filter((b) => b.enabled !== false);
  if (!visible.length) return null;
  return (
    <div
      className={'screensaver-controls --' + position}
      onClick={(e) => e.stopPropagation()}
    >
      {visible.map((button, i) => {
        const label = buttonLabel(button, paused, locale);
        return (
          <button
            key={i}
            className="screensaver-button"
            aria-label={label}
            title={label}
            onClick={() => onAction(button)}
          >
            <i className={'mdi ' + buttonIcon(button, paused)} />
          </button>
        );
      })}
    </div>
  );
}
