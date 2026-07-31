import { Outlet } from 'react-router-dom';
import { ThemeToggle } from '../components/common/ThemeToggle';

export function AuthLayout() {
  return (
    <div className="auth-page">
      <div className="auth-page__theme-toggle">
        <ThemeToggle />
      </div>
      <div className="auth-page__panel">
        <div className="auth-page__brand">VetLink-Hub</div>
        <Outlet />
      </div>
    </div>
  );
}
