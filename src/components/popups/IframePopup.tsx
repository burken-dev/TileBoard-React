import { useRef } from 'react';
import type { CSSProperties } from 'react';
import { translate } from '../../i18n/translations';
import { useAppStore } from '../../store';
import { usePopupBehavior } from './usePopupBehavior';
import { entityTitle, getItemEntity } from '../../utils/entity';
import { getItemFieldValue } from '../../utils/fields';
import { callFunction } from '../../utils/functions';

export default function IframePopup() {
  const activeIframe = useAppStore((s) => s.activeIframe);
  const closeIframe = useAppStore((s) => s.closeIframe);
  const states = useAppStore((s) => s.entities);
  const locale = useAppStore((s) => s.config.locale);
  const entity = activeIframe ? getItemEntity(activeIframe, states) : null;
  const ref = useRef<HTMLDivElement>(null);
  usePopupBehavior(ref, closeIframe, Boolean(activeIframe && entity));

  if (!activeIframe || !entity) return null;

  const classes = getItemFieldValue('iframeClasses', states, activeIframe, entity);
  const styles = (getItemFieldValue(
    'iframeStyles',
    states,
    activeIframe,
    entity,
  ) ?? {}) as CSSProperties;
  const url =
    typeof activeIframe.url === 'function'
      ? String(callFunction(activeIframe.url, [activeIframe, entity]))
      : activeIframe.url;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      className={
        'iframe-popup' +
        (classes ? ' ' + (Array.isArray(classes) ? classes.join(' ') : String(classes)) : '')
      }
    >
      <div className="iframe-popup-container" style={styles}>
        <div className="iframe-popup-title">
          <button
            type="button"
            className="iframe-popup-close"
            aria-label={translate(locale, 'popup.close')}
            onClick={() => closeIframe()}
          >
            <i className="mdi mdi-close" />
          </button>
          {entityTitle(activeIframe, entity, states)}
        </div>
        <div className="iframe-popup--iframe">
          <iframe src={String(url ?? '')} frameBorder="0" />
        </div>
      </div>
    </div>
  );
}