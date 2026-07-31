import { ConflictAlertCard } from './ConflictAlertCard';

const SEVERITY_ORDER = { critical: 0, warning: 1, information: 2 };

export function ConflictAlertList({ alerts }) {
  if (!alerts || alerts.length === 0) {
    return <p className="conflict-alert-list__empty">No conflicts were detected.</p>;
  }

  const sorted = [...alerts].sort((a, b) => {
    const rankA = SEVERITY_ORDER[a.severity] ?? 99;
    const rankB = SEVERITY_ORDER[b.severity] ?? 99;
    return rankA - rankB;
  });

  return (
    <ul className="conflict-alert-list">
      {sorted.map((alert, index) => (
        <li key={alert.conflictAlertId || `${alert.title}-${index}`}>
          <ConflictAlertCard alert={alert} />
        </li>
      ))}
    </ul>
  );
}
