import { translate } from '../i18n/translations';
import { useAppStore } from '../store';
import { parseHtmlToReact } from '../utils/htmlParser';

export default function Notifications() {
  const notifications = useAppStore((s) => s.notifications);
  const removeNotification = useAppStore((s) => s.removeNotification);
  const clearNotifications = useAppStore((s) => s.clearNotifications);
  const config = useAppStore((s) => s.config);

  return (
    <div
      className={'noties-container -' + (config.notiesPosition ?? 'right')}
      aria-live="polite"
    >
      {notifications.map((noty) => (
        <div
          key={String(noty.id)}
          className={
            'noty -' + (noty.type ?? 'info') + (noty.showed ? ' -showed' : '')
          }
        >
          <div className="noty-header">
            {noty.title ? <div className="noty-title">{noty.title}</div> : null}
            <button
              type="button"
              className="noty-close"
              aria-label={translate(config.locale, 'notifications.close')}
              onClick={() => removeNotification(noty.id as string | number)}
            >
              <i className="mdi mdi-close" />
            </button>
          </div>
          <div className="noty-content">
            {noty.icon ? (
              <div className="noty-icon">
                <i className={'mdi ' + noty.icon} />
              </div>
            ) : null}
            <div className="noty-message">{parseHtmlToReact(noty.message ?? '')}</div>
          </div>
          {noty.lifetime ? (
            <div className="noty-lifetime">
              <div
                className="noty-lifetime-line"
                style={{ animationDuration: `${noty.lifetime}s` }}
              />
            </div>
          ) : null}
        </div>
      ))}
      {notifications.length > 1 ? (
        <button
          type="button"
          className="noties-button"
          onClick={() => clearNotifications()}
        >
          {translate(config.locale, 'notifications.clearAll')}
        </button>
      ) : null}
    </div>
  );
}