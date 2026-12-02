import {
  LayoutDashboard,
  UserRound,
  ListChecks,
  CalendarCheck,
  CalendarClock,
  Heart,
  ClipboardList,
  Star,
  MapPin,
} from 'lucide-react';

export const PROVIDER_NAVIGATION = [
  { label: 'Dashboard', path: '/provider', end: true, icon: LayoutDashboard, mobilePrimary: true },
  { label: 'My Services', mobileLabel: 'Services', path: '/provider/services', icon: ListChecks, mobilePrimary: true },
  {
    label: 'Service Bookings',
    mobileLabel: 'Bookings',
    path: '/provider/bookings',
    icon: CalendarCheck,
    mobilePrimary: true,
  },
  {
    label: 'Availability',
    mobileLabel: 'Hours',
    path: '/provider/availability',
    icon: CalendarClock,
    mobilePrimary: true,
  },
  {
    label: 'Business Profile',
    mobileLabel: 'Profile',
    path: '/provider/profile',
    icon: UserRound,
    mobilePrimary: true,
  },
  { label: 'Adoption Listings', path: '/provider/adoptions', icon: Heart },
  { label: 'Adoption Applications', path: '/provider/adoption-applications', icon: ClipboardList },
  { label: 'Reviews', path: '/provider/reviews', icon: Star },
  { label: 'Business Location', path: '/provider/location', icon: MapPin },
];
