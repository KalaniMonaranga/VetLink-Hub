import { useEffect, useRef, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';
import { useRealtime } from '../../hooks/useRealtime';

// Reconnection attempts beyond this are "taking longer than expected" and
// worth surfacing; below it, Socket.IO's own backoff is still working
// silently as intended (per spec: no permanent banner during normal ops).
const SLOW_RECONNECT_THRESHOLD = 3;
const SUCCESS_BANNER_DURATION_MS = 3000;

export function ConnectionStatusBanner() {
  const { isConnected, reconnectAttempts } = useRealtime();
  const [showSuccess, setShowSuccess] = useState(false);
  const wasDisconnected = useRef(false);

  useEffect(() => {
    if (!isConnected) {
      wasDisconnected.current = true;
      return undefined;
    }

    if (wasDisconnected.current) {
      wasDisconnected.current = false;
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), SUCCESS_BANNER_DURATION_MS);
      return () => clearTimeout(timer);
    }

    return undefined;
  }, [isConnected]);

  if (showSuccess) {
    return (
      <div className="connection-banner connection-banner--success" role="status">
        <Wifi aria-hidden="true" size={14} />
        Live updates reconnected
      </div>
    );
  }

  if (!isConnected && reconnectAttempts >= SLOW_RECONNECT_THRESHOLD) {
    return (
      <div className="connection-banner connection-banner--warning" role="status">
        <WifiOff aria-hidden="true" size={14} />
        Live updates unavailable — reconnecting...
      </div>
    );
  }

  return null;
}
