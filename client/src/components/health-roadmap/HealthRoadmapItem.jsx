import { RoadmapPriorityBadge } from './RoadmapPriorityBadge';

const STATUS_LABELS = {
  completed: 'Completed',
  upcoming: 'Upcoming',
  due_soon: 'Due soon',
  overdue: 'Overdue',
  informational: 'Informational',
};

const EVENT_TYPE_LABELS = {
  vaccination: 'Vaccination',
  breed_health: 'Breed health awareness',
};

function formatDate(value) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString();
}

export function HealthRoadmapItem({ event }) {
  const dueDate = formatDate(event.dueDate);
  const statusLabel = STATUS_LABELS[event.status] || 'Not provided';

  return (
    <li className="roadmap-item">
      <article aria-labelledby={`${event.title}-title`}>
        <div className="roadmap-item__header">
          <span id={`${event.title}-title`} className="roadmap-item__title">
            {event.title}
          </span>
          <RoadmapPriorityBadge priority={event.priority} />
        </div>

        <dl className="roadmap-item__meta">
          <div>
            <dt>Category</dt>
            <dd>{EVENT_TYPE_LABELS[event.eventType] || 'Not provided'}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{statusLabel}</dd>
          </div>
          <div>
            <dt>Due date</dt>
            <dd>{dueDate || 'Not applicable'}</dd>
          </div>
          {event.sourceRuleId && (
            <div>
              <dt>Rule reference</dt>
              <dd>{event.sourceRuleId}</dd>
            </div>
          )}
          {event.severity && (
            <div>
              <dt>Severity</dt>
              <dd>{event.severity}</dd>
            </div>
          )}
        </dl>

        {event.description && <p className="roadmap-item__description">{event.description}</p>}
        {event.disclaimer && <p className="roadmap-notice">{event.disclaimer}</p>}
      </article>
    </li>
  );
}
