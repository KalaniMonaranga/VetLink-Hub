import { useSocketEvent } from './useSocketEvent';
import { SOCKET_EVENTS } from '../realtime/socketEvents';

const APPOINTMENT_EVENTS = [
  SOCKET_EVENTS.APPOINTMENT_CREATED,
  SOCKET_EVENTS.APPOINTMENT_UPDATED,
  SOCKET_EVENTS.APPOINTMENT_CANCELLED,
  SOCKET_EVENTS.APPOINTMENT_CONFIRMED,
  SOCKET_EVENTS.APPOINTMENT_REMINDER,
];

// Registers `onEvent` against every appointment:* event. Each event's raw
// payload (appointmentId, status, updatedAt/scheduledStart) is passed
// straight through — callers decide whether to patch local state or trigger
// a refetch, and are responsible for ignoring stale updatedAt values.
export function useAppointmentRealtime(onEvent) {
  useSocketEvent(APPOINTMENT_EVENTS[0], onEvent);
  useSocketEvent(APPOINTMENT_EVENTS[1], onEvent);
  useSocketEvent(APPOINTMENT_EVENTS[2], onEvent);
  useSocketEvent(APPOINTMENT_EVENTS[3], onEvent);
  useSocketEvent(APPOINTMENT_EVENTS[4], onEvent);
}
