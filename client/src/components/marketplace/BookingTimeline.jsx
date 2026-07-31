const STATUS_LABELS = {
  requested: 'Requested',
  accepted: 'Accepted',
  rejected: 'Rejected',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled_by_owner: 'Cancelled by owner',
  cancelled_by_provider: 'Cancelled by provider',
};

function formatDateTime(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function BookingTimeline({ booking }) {
  const events = [];

  if (booking.createdAt) {
    events.push({ label: 'Requested', at: booking.createdAt });
  }
  if (booking.acceptedAt) {
    events.push({ label: 'Accepted', at: booking.acceptedAt });
  }
  if (booking.startedAt) {
    events.push({ label: 'Started', at: booking.startedAt });
  }
  if (booking.completedAt) {
    events.push({ label: 'Completed', at: booking.completedAt });
  }
  if (booking.rejectedAt) {
    events.push({ label: 'Rejected', at: booking.rejectedAt });
  }
  if (booking.cancelledAt) {
    events.push({ label: 'Cancelled', at: booking.cancelledAt });
  }

  if (events.length === 0) {
    return (
      <p className="booking-timeline__empty">
        Current status: {STATUS_LABELS[booking.status] || booking.status}
      </p>
    );
  }

  return (
    <ol className="booking-timeline">
      {events.map((event) => (
        <li key={event.label} className="booking-timeline__item">
          <span className="booking-timeline__label">{event.label}</span>
          <span className="booking-timeline__date">{formatDateTime(event.at)}</span>
        </li>
      ))}
    </ol>
  );
}
