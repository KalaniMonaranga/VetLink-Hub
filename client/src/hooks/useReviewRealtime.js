import { useSocketEvent } from './useSocketEvent';
import { SOCKET_EVENTS } from '../realtime/socketEvents';

// Registers `onEvent` against review:created and review:moderated.
export function useReviewRealtime(onEvent) {
  useSocketEvent(SOCKET_EVENTS.REVIEW_CREATED, onEvent);
  useSocketEvent(SOCKET_EVENTS.REVIEW_MODERATED, onEvent);
}
