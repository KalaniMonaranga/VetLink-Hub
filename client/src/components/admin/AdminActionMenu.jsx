/**
 * actions: [{ label, onClick, tone?('primary'|'secondary'|'danger'), disabled? }]
 * Rendered as a plain, keyboard-accessible button group rather than a
 * hidden dropdown, so every action has a visible, descriptive label.
 */
export function AdminActionMenu({ actions }) {
  if (!actions || actions.length === 0) return null;

  return (
    <div className="admin-action-menu">
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          className={`btn btn--${action.tone || 'secondary'}`}
          onClick={action.onClick}
          disabled={action.disabled}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
