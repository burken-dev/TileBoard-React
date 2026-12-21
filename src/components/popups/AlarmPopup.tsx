import { useRef } from 'react';
import { translate } from '../../i18n/translations';
import { useAppStore } from '../../store';
import { usePopupBehavior } from './usePopupBehavior';
import { entityState, getItemEntity } from '../../utils/entity';

export default function AlarmPopup() {
  const activeAlarm = useAppStore((s) => s.activeAlarm);
  const alarmCode = useAppStore((s) => s.alarmCode);
  const states = useAppStore((s) => s.entities);
  const closeAlarm = useAppStore((s) => s.closeAlarm);
  const locale = useAppStore((s) => s.config.locale);
  const inputAlarmDigit = useAppStore((s) => s.inputAlarmDigit);
  const clearAlarmCode = useAppStore((s) => s.clearAlarmCode);
  const actionAlarm = useAppStore((s) => s.actionAlarm);
  const entity = activeAlarm ? getItemEntity(activeAlarm, states) : null;
  const ref = useRef<HTMLDivElement>(null);
  usePopupBehavior(ref, closeAlarm, Boolean(activeAlarm && entity));

  if (!activeAlarm || !entity) return null;
  const hasCode = !!entity.attributes.code_format;
  const armed = entity.state !== 'disarmed';

  return (
    <div className="alarm-popup" ref={ref} role="dialog" aria-modal="true">
      <div className="alarm-popup-overlay" onClick={() => closeAlarm()} />
      <div className={'alarm-popup-container' + (hasCode ? '' : ' -no-code')}>
        <button
          type="button"
          className="alarm-popup-close"
          aria-label={translate(locale, 'popup.close')}
          onClick={() => closeAlarm()}
        >
          <i className="mdi mdi-close" />
        </button>

        <div className="alarm-popup-state">
          <span>{entityState(activeAlarm, entity, states)}</span>
        </div>

        {hasCode && (
          <div className="alarm-popup-input-container">
            <div className="alarm-popup-input">
              {alarmCode ? (
                <div className="alarm-popup-input-code">
                  {alarmCode.split('').map((_d, i) => (
                    <span key={i}>•</span>
                  ))}
                </div>
              ) : (
                <div className="alarm-popup-input-placeholder">
                  {translate(locale, 'alarm.enterCode')}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="alarm-popup-buttons">
          {hasCode && (
            <>
              {[6, 3, 0].map((line, li) => (
                <div className="alarm-popup-buttons-line" key={li}>
                  {[1, 2, 3].map((button) => (
                    <div
                      className="alarm-popup-button"
                      key={button}
                      onClick={() => inputAlarmDigit(button + line)}
                    >
                      {button + line}
                    </div>
                  ))}
                </div>
              ))}
              <div className="alarm-popup-buttons-line">
                <div className="alarm-popup-button -l2" onClick={() => inputAlarmDigit(0)}>
                  0
                </div>
                <div className="alarm-popup-button -warning" onClick={() => clearAlarmCode()}>
                  <div className="mdi mdi-close" />
                </div>
              </div>
            </>
          )}

          <div className="alarm-popup-buttons-line">
            {!armed && (
              <>
                <div
                  className="alarm-popup-button -icon -home"
                  onClick={() => actionAlarm('alarm_arm_home')}
                >
                  <div className="mdi mdi-bell-plus" /> {translate(locale, 'alarm.armHome')}
                </div>
                <div
                  className="alarm-popup-button -icon -away"
                  onClick={() => actionAlarm('alarm_arm_away')}
                >
                  <div className="mdi mdi-bell" /> {translate(locale, 'alarm.armAway')}
                </div>
                <div
                  className="alarm-popup-button -icon -night"
                  onClick={() => actionAlarm('alarm_arm_night')}
                >
                  <div className="mdi mdi-sleep" /> {translate(locale, 'alarm.armNight')}
                </div>
              </>
            )}
            {armed && (
              <div
                className="alarm-popup-button -icon -disarm"
                onClick={() => actionAlarm('alarm_disarm')}
              >
                <div className="mdi mdi-bell-off" /> {translate(locale, 'alarm.disarm')}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}