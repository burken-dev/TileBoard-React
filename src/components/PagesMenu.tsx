import { translate } from '../i18n/translations';
import { useAppStore } from '../store';
import { isHidden, resolveFields } from '../utils/fields';
import { PAGE_FIELDS } from '../utils/fields';

export default function PagesMenu() {
  const config = useAppStore((s) => s.config);
  const states = useAppStore((s) => s.entities);
  const activePage = useAppStore((s) => s.activePage);
  const openPage = useAppStore((s) => s.openPage);

  const menuPosition = config.menuPosition ?? 'left';
  const visibleCount = config.pages.filter((page) => !isHidden(page, states)).length;
  if (visibleCount <= 1) return null;

  return (
    <div className={'pages-menu -' + menuPosition}>
      <div className="pages-menu--scroll-indicator" />
      <div className="pages-menu--aligner" />
      <div className="pages-menu--items">
        {config.pages.map((p, index) => {
          const page = resolveFields(p, PAGE_FIELDS, states, null);
          const label =
            (page.title as string | undefined) ||
            translate(config.locale, 'page.label', { n: String(index + 1) });
          return isHidden(page, states) ? null : (
            <button
              type="button"
              key={index}
              className={
                'pages-menu--item' + (index === activePage ? ' -active' : '')
              }
              aria-label={label}
              aria-current={index === activePage ? 'page' : undefined}
              onClick={() => openPage(index)}
            >
              <i className={'mdi ' + ((page.icon as string | undefined) ?? '')} />
            </button>
          );
        })}
      </div>
    </div>
  );
}