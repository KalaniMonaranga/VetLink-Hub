import { LayoutDashboard, UserRound, Stethoscope } from 'lucide-react';

export const VETERINARIAN_NAVIGATION = [
  { label: 'Dashboard', path: '/veterinarian', end: true, icon: LayoutDashboard },
  { label: 'My Profile', path: '/veterinarian/profile', icon: UserRound },
  { label: 'Patients', path: '/veterinarian/patients', icon: Stethoscope },
];
