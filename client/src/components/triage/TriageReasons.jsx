export function TriageReasons({ reasons }) {
  if (!reasons || reasons.length === 0) return null;

  return (
    <section className="triage-reasons" aria-labelledby="triage-reasons-heading">
      <h3 id="triage-reasons-heading">Why this result</h3>
      <ul>
        {reasons.map((reason, index) => (
          // Reason text can legitimately repeat across matched rules, so
          // index must be part of the key.
          <li key={`${index}-${reason}`}>{reason}</li>
        ))}
      </ul>
    </section>
  );
}
