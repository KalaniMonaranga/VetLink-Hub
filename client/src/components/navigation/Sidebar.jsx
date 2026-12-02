import { NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';

export function Sidebar({ items, roleLabel, user, onLogout }) {
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Account';

  return (
    <aside className="app-sidebar" aria-label="Primary">
      <div className="app-sidebar__brand">VetLink-Hub</div>

      <div className="app-sidebar__identity">
        <div className="app-sidebar__identity-text">
          <span className="app-sidebar__name">{displayName}</span>
          <span className="app-sidebar__role">{roleLabel}</span>
        </div>
      </div>

      <nav className="app-sidebar__nav" aria-label={`${roleLabel} navigation`}>
        <ul className="app-sidebar__list">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `app-sidebar__link${isActive ? ' app-sidebar__link--active' : ''}`
                  }
                >
                  {Icon && <Icon className="app-sidebar__icon" aria-hidden="true" size={20} />}
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <button type="button" className="app-sidebar__logout" onClick={onLogout}>
        <LogOut aria-hidden="true" size={18} />
        <span>Log out</span>
      </button>
    </aside>
  );
}
