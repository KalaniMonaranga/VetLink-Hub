import { useEffect, useRef } from 'react';
import { useRealtime } from './useRealtime';

// Subscribes to a single socket event for the lifetime of the calling
// component. The handler is kept in a ref so callers can pass an inline
// arrow function without re-subscribing (and double-registering) on every
// render — only a change in `socket` or `eventName` re-runs the effect.
export function useSocketEvent(eventName, handler) {
  const { socket } = useRealtime();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!socket || !eventName) {
      return undefined;
    }

    const listener = (...args) => handlerRef.current?.(...args);
    socket.on(eventName, listener);

    return () => {
      socket.off(eventName, listener);
    };
  }, [socket, eventName]);
}
