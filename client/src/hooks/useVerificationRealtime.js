import { useSocketEvent } from './useSocketEvent';
import { SOCKET_EVENTS } from '../realtime/socketEvents';

// Registers `onEvent` against verification:updated (vet/provider/clinic
// verification status changes).
export function useVerificationRealtime(onEvent) {
  useSocketEvent(SOCKET_EVENTS.VERIFICATION_UPDATED, onEvent);
}
