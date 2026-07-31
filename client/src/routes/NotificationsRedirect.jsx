import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME_PATH } from '../config/roles';
import { AppLoader } from '../components/common/AppLoader';

// A bare "/notifications" link (e.g. from an email or a bookmark) should
// still work for every role, even though the actual page is mounted under
// each role's own layout so it gets that role's Topbar/Sidebar chrome.
export function NotificationsRedirect() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <AppLoader label="Loading..." />;
  }

  const homePath = ROLE_HOME_PATH[user?.role];
  return <Navigate to={homePath ? `${homePath}/notifications` : '/login'} replace />;
}
