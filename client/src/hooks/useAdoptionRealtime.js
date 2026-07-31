import { useSocketEvent } from './useSocketEvent';
import { SOCKET_EVENTS } from '../realtime/socketEvents';

// Registers `onEvent` against every adoption-application:* event.
export function useAdoptionRealtime(onEvent) {
  useSocketEvent(SOCKET_EVENTS.ADOPTION_APPLICATION_CREATED, onEvent);
  useSocketEvent(SOCKET_EVENTS.ADOPTION_APPLICATION_UPDATED, onEvent);
  useSocketEvent(SOCKET_EVENTS.ADOPTION_APPLICATION_APPROVED, onEvent);
  useSocketEvent(SOCKET_EVENTS.ADOPTION_APPLICATION_REJECTED, onEvent);
  useSocketEvent(SOCKET_EVENTS.ADOPTION_APPLICATION_WITHDRAWN, onEvent);
}
