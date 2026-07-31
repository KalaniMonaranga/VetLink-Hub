import {
  LayoutDashboard,
  UserRound,
  PawPrint,
  CalendarDays,
  Siren,
  ClipboardList,
  Store,
  Heart,
} from 'lucide-react';

export const OWNER_NAVIGATION = [
  { label: 'Dashboard', path: '/owner', end: true, icon: LayoutDashboard },
  { label: 'My Profile', path: '/owner/profile', icon: UserRound },
  { label: 'My Pets', path: '/owner/pets', icon: PawPrint },
  { label: 'Appointments', path: '/owner/appointments', icon: CalendarDays },
  { label: 'Marketplace', path: '/owner/marketplace', icon: Store },
  { label: 'Service Bookings', path: '/owner/service-bookings', icon: ClipboardList },
  { label: 'Adoptions', path: '/owner/adoptions', icon: Heart },
  { label: 'Emergency Assistance', path: '/owner/emergency', icon: Siren },
  { label: 'Triage History', path: '/owner/triage-history', icon: ClipboardList },
];
