import { useEffect, useId, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutGrid, X } from 'lucide-react';

// The bottom bar only has room for a handful of one-thumb-reach tabs.
// When a nav config marks some items mobilePrimary, up to the first 4 of
// those become direct tabs; everything else (remaining primary items past
// 4, plus every non-primary item) is still reachable through a 5th "More"
// tab that opens a bottom sheet listing the rest — so every desktop
// sidebar link stays reachable on mobile, none are silently dropped.
// Configs with no mobilePrimary flags at all show everything directly,
// unchanged from before (only used by short navs that already fit).
const MAX_PRIMARY_TABS = 4;

export function MobileNavigation({ items }) {
  const [isSheetOpen, setSheetOpen] = useState(false);
  const location = useLocation();
  const sheetId = useId();
  const moreButtonRef = useRef(null);

  const hasPrimaryFlag = items.some((item) => item.mobilePrimary);
  const primaryItems = hasPrimaryFlag ? items.filter((item) => item.mobilePrimary) : items;
  const tabItems = hasPrimaryFlag ? primaryItems.slice(0, MAX_PRIMARY_TABS) : primaryItems;
  const overflowItems = hasPrimaryFlag
    ? items.filter((item) => !tabItems.includes(item))
    : [];
  const isOverflowActive = overflowItems.some((item) =>
    item.end ? location.pathname === item.path : location.pathname.startsWith(item.path)
  );

  // Close the sheet on route change so navigating from it doesn't leave it open.
  useEffect(() => {
    setSheetOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isSheetOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSheetOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    // The floating chat widget shares the same bottom-right corner as the
    // sheet's content grid; step it out of the way while the sheet is open.
    document.body.classList.add('mobile-sheet-open');
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      document.body.classList.remove('mobile-sheet-open');
    };
  }, [isSheetOpen]);

  const closeSheet = () => {
    setSheetOpen(false);
    moreButtonRef.current?.focus();
  };

  return (
    <>
      <nav className="app-mobile-nav" aria-label="Primary">
        <ul className="app-mobile-nav__list">
          {tabItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `app-mobile-nav__link${isActive ? ' app-mobile-nav__link--active' : ''}`
                  }
                >
                  {Icon && <Icon aria-hidden="true" size={20} />}
                  <span>{item.mobileLabel || item.label}</span>
                </NavLink>
              </li>
            );
          })}

          {overflowItems.length > 0 && (
            <li>
              <button
                type="button"
                ref={moreButtonRef}
                className={`app-mobile-nav__link${isOverflowActive ? ' app-mobile-nav__link--active' : ''}`}
                aria-haspopup="true"
                aria-expanded={isSheetOpen}
                aria-controls={sheetId}
                onClick={() => setSheetOpen(true)}
              >
                <LayoutGrid aria-hidden="true" size={20} />
                <span>More</span>
              </button>
            </li>
          )}
        </ul>
      </nav>

      {overflowItems.length > 0 && (
        <div
          className={`mobile-more-sheet${isSheetOpen ? ' mobile-more-sheet--open' : ''}`}
          aria-hidden={!isSheetOpen}
        >
          <button
            type="button"
            className="mobile-more-sheet__backdrop"
            aria-label="Close menu"
            tabIndex={isSheetOpen ? 0 : -1}
            onClick={closeSheet}
          />
          <div
            id={sheetId}
            className="mobile-more-sheet__panel"
            role="dialog"
            aria-modal="true"
            aria-label="More navigation options"
          >
            <div className="mobile-more-sheet__header">
              <span className="mobile-more-sheet__handle" aria-hidden="true" />
              <button
                type="button"
                className="mobile-more-sheet__close"
                aria-label="Close menu"
                tabIndex={isSheetOpen ? 0 : -1}
                onClick={closeSheet}
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            <ul className="mobile-more-sheet__list">
              {overflowItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.end}
                      tabIndex={isSheetOpen ? 0 : -1}
                      className={({ isActive }) =>
                        `mobile-more-sheet__link${isActive ? ' mobile-more-sheet__link--active' : ''}`
                      }
                    >
                      {Icon && <Icon aria-hidden="true" size={20} />}
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
