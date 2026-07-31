export function PrescriptionSummary({ pet }) {
  if (!pet) {
    return null;
  }

  const allergies = Array.isArray(pet.ownerReportedAllergies) ? pet.ownerReportedAllergies : [];
  const conditions = Array.isArray(pet.ownerReportedConditions) ? pet.ownerReportedConditions : [];

  return (
    <section className="prescription-summary" aria-labelledby="prescription-summary-heading">
      <h3 id="prescription-summary-heading">{pet.name || 'Patient'}</h3>

      <dl className="prescription-summary__grid">
        <div>
          <dt>Pet ID</dt>
          <dd>{pet.petId}</dd>
        </div>
        {pet.species && (
          <div>
            <dt>Species</dt>
            <dd>{pet.species}</dd>
          </div>
        )}
        {pet.breed && (
          <div>
            <dt>Breed</dt>
            <dd>{pet.breed}</dd>
          </div>
        )}
      </dl>

      {allergies.length > 0 && (
        <div className="prescription-summary__list-field">
          <h4>Owner-reported allergies</h4>
          <ul>
            {allergies.map((allergy) => (
              <li key={allergy}>{allergy}</li>
            ))}
          </ul>
        </div>
      )}

      {conditions.length > 0 && (
        <div className="prescription-summary__list-field">
          <h4>Owner-reported conditions</h4>
          <ul>
            {conditions.map((condition) => (
              <li key={condition}>{condition}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="owner-reported-notice">
        This information is owner-reported and may not have been verified by a veterinarian.
      </p>
    </section>
  );
}
