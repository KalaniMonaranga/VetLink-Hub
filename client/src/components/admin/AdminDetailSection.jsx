/**
 * fields: [{ label, value }] — rendered as a semantic definition list.
 */
export function AdminDetailSection({ title, fields, children }) {
  return (
    <section className="admin-detail-section">
      {title && <h3>{title}</h3>}
      {fields && (
        <dl className="appointment-details-grid">
          {fields.map((field) => (
            <div key={field.label}>
              <dt>{field.label}</dt>
              <dd>{field.value ?? 'Not provided'}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}
