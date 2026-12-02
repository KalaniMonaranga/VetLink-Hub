import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge';
import { ThemeToggle } from '../common/ThemeToggle';
import { NotificationBell } from '../notifications/NotificationBell';
import { broadcastLogout } from '../../realtime/tabCoordinator';

export function Topbar({ title, user, roleLabel, onLogout }) {
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Account';

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      const loggedOutUserId = user?._id;
      await onLogout();
      broadcastLogout(loggedOutUserId);
    } finally {
      setIsLoggingOut(false);
      navigate('/login', { replace: true });
    }
  };

  return (
    <header className="app-topbar">
      <h1 className="app-topbar__title">{title}</h1>

      <div className="app-topbar__user">
        <div className="app-topbar__user-info">
          <span className="app-topbar__user-name">{displayName}</span>
          <span className="app-topbar__user-role">{roleLabel}</span>
        </div>
        {user?.accountStatus && <StatusBadge status={user.accountStatus} />}
        <NotificationBell />
        <ThemeToggle />
        <button
          type="button"
          className="app-topbar__logout"
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? 'Logging out...' : 'Log out'}
        </button>
      </div>
    </header>
  );
}
