import {
  LayoutDashboard,
  UserRound,
  PawPrint,
  CalendarDays,
  Siren,
  ClipboardList,
  Store,
  Heart,
  MapPin,
} from 'lucide-react';

export const OWNER_NAVIGATION = [
  { label: 'Dashboard', path: '/owner', end: true, icon: LayoutDashboard, mobilePrimary: true },
  { label: 'My Pets', mobileLabel: 'Pets', path: '/owner/pets', icon: PawPrint, mobilePrimary: true },
  {
    label: 'Appointments',
    mobileLabel: 'Visits',
    path: '/owner/appointments',
    icon: CalendarDays,
    mobilePrimary: true,
  },
  {
    label: 'Emergency Assistance',
    mobileLabel: 'SOS',
    path: '/owner/emergency',
    icon: Siren,
    mobilePrimary: true,
  },
  { label: 'My Profile', mobileLabel: 'Profile', path: '/owner/profile', icon: UserRound, mobilePrimary: true },
  { label: 'Nearby Clinics', path: '/owner/clinics/nearby', icon: MapPin },
  { label: 'Nearby Providers', path: '/owner/providers/nearby', icon: MapPin },
  { label: 'Marketplace', path: '/owner/marketplace', icon: Store },
  { label: 'Service Bookings', path: '/owner/service-bookings', icon: ClipboardList },
  { label: 'Adoptions', path: '/owner/adoptions', icon: Heart },
  { label: 'Triage History', path: '/owner/triage-history', icon: ClipboardList },
];
