import { useSocketEvent } from './useSocketEvent';
import { SOCKET_EVENTS } from '../realtime/socketEvents';

// Registers `onEvent` against every emergency:* event (created, updated,
// clinic-matched, clinic-selected, cancelled).
export function useEmergencyRealtime(onEvent) {
  useSocketEvent(SOCKET_EVENTS.EMERGENCY_CREATED, onEvent);
  useSocketEvent(SOCKET_EVENTS.EMERGENCY_UPDATED, onEvent);
  useSocketEvent(SOCKET_EVENTS.EMERGENCY_CLINIC_MATCHED, onEvent);
  useSocketEvent(SOCKET_EVENTS.EMERGENCY_CLINIC_SELECTED, onEvent);
  useSocketEvent(SOCKET_EVENTS.EMERGENCY_CANCELLED, onEvent);
}
