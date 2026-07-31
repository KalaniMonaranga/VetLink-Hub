import { NavLink } from 'react-router-dom';

export function MobileNavigation({ items }) {
  // When a nav config marks some items mobilePrimary, only those are shown
  // in the fixed bottom bar (five-plus items otherwise become unreadably
  // small); other items remain reachable via the desktop sidebar and any
  // in-page links. Configs with no mobilePrimary flags show everything,
  // unchanged from before.
  const hasPrimaryFlag = items.some((item) => item.mobilePrimary);
  const visibleItems = hasPrimaryFlag ? items.filter((item) => item.mobilePrimary) : items;

  return (
    <nav className="app-mobile-nav" aria-label="Primary">
      <ul className="app-mobile-nav__list">
        {visibleItems.map((item) => {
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
                {Icon && <Icon aria-hidden="true" size={22} />}
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
