import {
  LayoutDashboard,
  UserRound,
  ListChecks,
  CalendarCheck,
  CalendarClock,
  Heart,
  ClipboardList,
  Star,
} from 'lucide-react';

export const PROVIDER_NAVIGATION = [
  { label: 'Dashboard', path: '/provider', end: true, icon: LayoutDashboard },
  { label: 'My Services', path: '/provider/services', icon: ListChecks },
  { label: 'Service Bookings', path: '/provider/bookings', icon: CalendarCheck },
  { label: 'Availability', path: '/provider/availability', icon: CalendarClock },
  { label: 'Adoption Listings', path: '/provider/adoptions', icon: Heart },
  { label: 'Adoption Applications', path: '/provider/adoption-applications', icon: ClipboardList },
  { label: 'Reviews', path: '/provider/reviews', icon: Star },
  { label: 'Business Profile', path: '/provider/profile', icon: UserRound },
];
