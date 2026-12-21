import { lazy, Suspense, useRef, type CSSProperties } from 'react';
import type { TileConfig } from '../../config/types';
import { translate } from '../../i18n/translations';
import { useAppStore } from '../../store';
import { entityTitle, getItemEntity } from '../../utils/entity';
import { getItemFieldValue } from '../../utils/fields';
import { useGraphData } from '../charts/useGraphData';
import { usePopupBehavior } from './usePopupBehavior';

// ponytail: lazy Graph so the chart chunk only loads when the popup opens,
// not at startup (App mounts GraphPopup which returns null when closed).
const Graph = lazy(() => import('../charts/Graph'));

export default function GraphPopup() {
  const activeGraph = useAppStore((s) => s.activeGraph);
  if (!activeGraph) return null;
  return <GraphPopupContent item={activeGraph.item} />;
}

function GraphPopupContent({ item }: { item: TileConfig }) {
  const closeGraph = useAppStore((s) => s.closeGraph);
  const locale = useAppStore((s) => s.config.locale);
  const states = useAppStore((s) => s.entities);
  const ref = useRef<HTMLDivElement>(null);
  usePopupBehavior(ref, closeGraph);

  const entity = getItemEntity(item, states);
  const { model, options, isLoading, error } = useGraphData(item, entity, 'history');

  const classes = getItemFieldValue('history.classes', states, item, entity);
  const styles = (getItemFieldValue('history.styles', states, item, entity) ?? {}) as CSSProperties;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      className={
        'history-popup' +
        (classes ? ' ' + (Array.isArray(classes) ? classes.join(' ') : String(classes)) : '')
      }
    >
      <div className="history-popup-container" style={styles}>
        <div className="history-popup-title">
          <button
            type="button"
            className="history-popup-close"
            aria-label={translate(locale, 'popup.close')}
            onClick={() => closeGraph()}
          >
            <i className="mdi mdi-close" />
          </button>
          {entityTitle(item, entity, states)}
        </div>
        <div className="history-popup-container history-popup-container--canvas">
          <div className="history-popup--canvas">
            <div className="history-popup--placeholder">
              {isLoading && !error && <span>{translate(locale, 'graph.loading')}</span>}
              {error && <span>{error}</span>}
            </div>
            {!isLoading && !error && model && (
              <Suspense fallback={null}>
                <Graph model={model} options={options} />
              </Suspense>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}