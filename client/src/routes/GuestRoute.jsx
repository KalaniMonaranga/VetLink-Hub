import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME_PATH } from '../config/roles';
import { AppLoader } from '../components/common/AppLoader';

export function GuestRoute() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <AppLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to={ROLE_HOME_PATH[user?.role] || '/'} replace />;
  }

  return <Outlet />;
}
