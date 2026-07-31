const MEDICAL_SUMMARY_FIELDS = [
  { key: 'medicalRecordCount', label: 'Medical records' },
  { key: 'vaccinationCount', label: 'Vaccinations' },
  { key: 'activePrescriptionCount', label: 'Active prescriptions' },
  { key: 'latestVisitDate', label: 'Latest visit' },
];

function formatSummaryValue(key, value) {
  if (key === 'latestVisitDate') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Not provided' : date.toLocaleDateString();
  }
  return value;
}

export function PetHealthSummary({ pet, medicalSummary }) {
  const allergies = Array.isArray(pet?.ownerReportedAllergies) ? pet.ownerReportedAllergies : [];
  const conditions = Array.isArray(pet?.ownerReportedConditions) ? pet.ownerReportedConditions : [];

  const availableSummaryFields = MEDICAL_SUMMARY_FIELDS.filter(
    ({ key }) => typeof medicalSummary?.[key] === 'number' || (key === 'latestVisitDate' && medicalSummary?.[key])
  );

  return (
    <section className="pet-health-summary" aria-labelledby="pet-health-summary-heading">
      <h3 id="pet-health-summary-heading">Health Summary</h3>

      <div>
        <h4>Owner-reported allergies</h4>
        {allergies.length > 0 ? (
          <ul className="pet-health-summary__list">
            {allergies.map((allergy) => (
              <li key={allergy} className="pet-health-summary__item">
                {allergy}
              </li>
            ))}
          </ul>
        ) : (
          <p>No owner-reported allergies.</p>
        )}
      </div>

      <div>
        <h4>Owner-reported health conditions</h4>
        {conditions.length > 0 ? (
          <ul className="pet-health-summary__list">
            {conditions.map((condition) => (
              <li key={condition} className="pet-health-summary__item">
                {condition}
              </li>
            ))}
          </ul>
        ) : (
          <p>No owner-reported health conditions.</p>
        )}
      </div>

      <p className="pet-health-summary__notice">
        This information is reported by the pet owner and may not have been verified by a veterinarian.
      </p>
      <p className="pet-health-summary__notice">
        This information does not represent a veterinary diagnosis.
      </p>

      <div className="pet-medical-summary">
        <h4>Medical Summary</h4>
        {availableSummaryFields.length > 0 ? (
          <dl className="pet-identity-grid">
            {availableSummaryFields.map(({ key, label }) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{formatSummaryValue(key, medicalSummary[key])}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>No verified medical summary is currently available.</p>
        )}
      </div>
    </section>
  );
}
