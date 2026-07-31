import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../config/roles';
import { VETERINARIAN_NAVIGATION } from '../config/veterinarianNavigation';
import { Sidebar } from '../components/navigation/Sidebar';
import { Topbar } from '../components/navigation/Topbar';
import { MobileNavigation } from '../components/navigation/MobileNavigation';

export function VeterinarianLayout() {
  const { user, logout } = useAuth();
  const roleLabel = ROLE_LABELS[user?.role] || 'Veterinarian';

  return (
    <div className="app-shell">
      <Sidebar items={VETERINARIAN_NAVIGATION} roleLabel={roleLabel} user={user} onLogout={logout} />

      <div className="app-shell__body">
        <Topbar title={roleLabel} user={user} roleLabel={roleLabel} onLogout={logout} />

        <main className="app-shell__main">
          <Outlet />
        </main>
      </div>

      <MobileNavigation items={VETERINARIAN_NAVIGATION} />
    </div>
  );
}
