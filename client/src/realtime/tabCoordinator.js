const CHANNEL_NAME = 'vetlink-tab-coordination';
const TAB_ID = `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const CLAIM_TTL_MS = 4000;

let channel = null;

function getChannel() {
  if (channel !== null) {
    return channel;
  }
  if (typeof BroadcastChannel === 'undefined') {
    channel = false;
    return channel;
  }
  channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

/**
 * Only safe, non-sensitive fields may travel over this channel: an
 * eventId/notificationId, an event type, a timestamp, and the originating
 * tab id. Never pass tokens, full user records, or medical details.
 */
function postMessage(message) {
  const ch = getChannel();
  if (!ch) {
    return;
  }
  ch.postMessage({ ...message, tabId: TAB_ID, sentAt: Date.now() });
}

// Best-effort, race-tolerant claim: every tab that sees the same eventId
// records it locally, and whichever tab's claim broadcast is observed first
// by a given listener is the one that renders the toast/browser notification
// there. Since each tab evaluates independently, the guarantee is "at least
// one tab shows it, duplicates are rare and self-limiting via the TTL", not
// distributed consensus — acceptable for a non-critical UX affordance.
const seenClaims = new Map();

function pruneClaims() {
  const cutoff = Date.now() - CLAIM_TTL_MS;
  for (const [key, ts] of seenClaims) {
    if (ts < cutoff) {
      seenClaims.delete(key);
    }
  }
}

export function claimEvent(eventId) {
  if (!eventId) {
    return true;
  }
  pruneClaims();
  if (seenClaims.has(eventId)) {
    return false;
  }
  seenClaims.set(eventId, Date.now());
  postMessage({ kind: 'claim-event', eventId });
  return true;
}

export function onTabMessage(callback) {
  const ch = getChannel();
  if (!ch) {
    return () => {};
  }

  const listener = (event) => {
    const data = event.data;
    if (!data || data.tabId === TAB_ID) {
      return;
    }

    if (data.kind === 'claim-event' && data.eventId) {
      pruneClaims();
      seenClaims.set(data.eventId, Date.now());
    }

    callback(data);
  };

  ch.addEventListener('message', listener);
  return () => ch.removeEventListener('message', listener);
}

export function broadcastMarkRead(notificationId) {
  postMessage({ kind: 'notification-read', notificationId });
}

export function broadcastLogout(userId) {
  postMessage({ kind: 'logout', userId });
}

export function getTabId() {
  return TAB_ID;
}
