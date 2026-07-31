import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AppLoader } from '../components/common/AppLoader';
import { AccountStatusScreen } from '../components/common/AccountStatusScreen';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading, blockedStatus, logout } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AppLoader label="Restoring your session..." />;
  }

  if (blockedStatus && !isAuthenticated) {
    return <AccountStatusScreen status={blockedStatus} onLogout={logout} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
