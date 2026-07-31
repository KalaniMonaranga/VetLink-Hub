export function FirstAidGuidance({ guidance, recommendedAction }) {
  if ((!guidance || guidance.length === 0) && !recommendedAction) return null;

  return (
    <section className="first-aid-guidance" aria-labelledby="first-aid-heading">
      <h3 id="first-aid-heading">Safe first-aid guidance</h3>
      {guidance && guidance.length > 0 && (
        <ul>
          {guidance.map((item, index) => (
            // guidance strings can legitimately repeat across multiple
            // matched rules (e.g. two age-based rules with the same
            // first-aid advice), so index must be part of the key.
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      )}
      {recommendedAction && (
        <p className="first-aid-guidance__recommended-action">
          <strong>Recommended action:</strong> {recommendedAction}
        </p>
      )}
    </section>
  );
}
