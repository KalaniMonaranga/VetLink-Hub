export function VeterinarianProfileSummary({ veterinarian, user }) {
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Not provided';
  const qualifications = Array.isArray(veterinarian?.qualifications) ? veterinarian.qualifications : [];

  return (
    <section className="veterinarian-profile-summary" aria-labelledby="veterinarian-profile-heading">
      <h3 id="veterinarian-profile-heading">Profile</h3>

      <dl className="pet-identity-grid">
        <div>
          <dt>Veterinarian ID</dt>
          <dd>{veterinarian?.veterinarianId || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Full name</dt>
          <dd>{fullName}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{user?.email || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>{veterinarian?.phone || user?.phone || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Professional registration number</dt>
          <dd>{veterinarian?.doctorRegistrationNumber || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Specialization</dt>
          <dd>{veterinarian?.specialization || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Years of experience</dt>
          <dd>
            {typeof veterinarian?.yearsOfExperience === 'number'
              ? veterinarian.yearsOfExperience
              : 'Not provided'}
          </dd>
        </div>
        <div>
          <dt>Account status</dt>
          <dd>{user?.accountStatus || 'Not provided'}</dd>
        </div>
      </dl>

      <div>
        <h4>Qualifications</h4>
        {qualifications.length > 0 ? (
          <ul className="pet-health-summary__list">
            {qualifications.map((qualification) => (
              <li key={qualification} className="pet-health-summary__item">
                {qualification}
              </li>
            ))}
          </ul>
        ) : (
          <p>Not provided</p>
        )}
      </div>
    </section>
  );
}
