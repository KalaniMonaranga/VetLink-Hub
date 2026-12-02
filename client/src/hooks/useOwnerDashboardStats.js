import { useCallback, useEffect, useState } from 'react';
import { petService } from '../services/petService';
import { appointmentService } from '../services/appointmentService';
import { emergencyRequestService } from '../services/emergencyRequestService';
import { useSocketEvent } from './useSocketEvent';
import { SOCKET_EVENTS } from '../realtime/socketEvents';

const UPCOMING_APPOINTMENT_STATUSES = ['requested', 'confirmed'];
const ACTIVE_EMERGENCY_STATUSES = [
  'pending',
  'matching',
  'matched',
  'clinic_selected',
  'accepted',
  'en_route',
  'arrived',
];

const INITIAL_STATS = {
  totalPets: 0,
  totalAppointments: 0,
  upcomingAppointments: 0,
  pendingAppointments: 0,
  activeEmergencies: 0,
};

// Every stat here comes straight from the owner's own REST resources
// (pets/appointments/emergency-requests) rather than a dedicated summary
// endpoint, so counts are always exactly what the owner would see by
// opening those pages themselves.
//
// "Real-time" is driven off notification:new: the server notifies the
// owner (via their own user:<id> socket room) on every appointment/
// emergency status change that concerns them, so a fresh notification is a
// reliable signal to refetch. appointment:*/emergency:* socket events exist
// too, but the server only broadcasts those to clinic/admin rooms today —
// they never reach the owner's socket, so they aren't used as a trigger here.
export function useOwnerDashboardStats() {
  const [stats, setStats] = useState(INITIAL_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadStats = useCallback(async () => {
    setLoadError(null);
    try {
      const [pets, appointments, emergencyRequests] = await Promise.all([
        petService.getPets(),
        appointmentService.getOwnerAppointments(),
        emergencyRequestService.getOwnerEmergencyRequests(),
      ]);

      setStats({
        totalPets: pets.length,
        totalAppointments: appointments.length,
        upcomingAppointments: appointments.filter((a) => UPCOMING_APPOINTMENT_STATUSES.includes(a.status))
          .length,
        pendingAppointments: appointments.filter((a) => a.status === 'requested').length,
        activeEmergencies: emergencyRequests.filter((e) => ACTIVE_EMERGENCY_STATUSES.includes(e.status))
          .length,
      });
    } catch (error) {
      setLoadError(error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useSocketEvent(
    SOCKET_EVENTS.NOTIFICATION_NEW,
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  return { stats, isLoading, loadError, refresh: loadStats };
}
