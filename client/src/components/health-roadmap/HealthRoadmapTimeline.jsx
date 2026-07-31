import { HealthRoadmapItem } from './HealthRoadmapItem';

export function HealthRoadmapTimeline({ title, events }) {
  if (events.length === 0) return null;

  return (
    <section className="roadmap-timeline" aria-labelledby={`${title}-heading`}>
      <h3 id={`${title}-heading`}>{title}</h3>
      <ul className="roadmap-item-list">
        {events.map((event, index) => (
          <HealthRoadmapItem key={`${event.eventType}-${event.title}-${index}`} event={event} />
        ))}
      </ul>
    </section>
  );
}
