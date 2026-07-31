const PRIORITY_LABELS = {
  low: 'Low priority',
  normal: 'Normal priority',
  high: 'High priority',
};

export function RoadmapPriorityBadge({ priority }) {
  const normalized = typeof priority === 'string' ? priority : '';
  const label = PRIORITY_LABELS[normalized] || 'Priority not provided';

  return <span className={`roadmap-priority roadmap-priority--${normalized || 'unknown'}`}>{label}</span>;
}
