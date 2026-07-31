import { useSocketEvent } from './useSocketEvent';
import { SOCKET_EVENTS } from '../realtime/socketEvents';

// Registers `onEvent` against every service-booking:* event.
export function useServiceBookingRealtime(onEvent) {
  useSocketEvent(SOCKET_EVENTS.SERVICE_BOOKING_CREATED, onEvent);
  useSocketEvent(SOCKET_EVENTS.SERVICE_BOOKING_UPDATED, onEvent);
  useSocketEvent(SOCKET_EVENTS.SERVICE_BOOKING_ACCEPTED, onEvent);
  useSocketEvent(SOCKET_EVENTS.SERVICE_BOOKING_REJECTED, onEvent);
  useSocketEvent(SOCKET_EVENTS.SERVICE_BOOKING_STARTED, onEvent);
  useSocketEvent(SOCKET_EVENTS.SERVICE_BOOKING_COMPLETED, onEvent);
  useSocketEvent(SOCKET_EVENTS.SERVICE_BOOKING_CANCELLED, onEvent);
}
