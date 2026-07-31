import { Link } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge';

const SPECIES_LABELS = {
  dog: 'Dog',
  cat: 'Cat',
  bird: 'Bird',
  rabbit: 'Rabbit',
  other: 'Other',
};

export function PetPassportHeader({ pet, passportCode }) {
  const petId = pet?.petId;
  const statusValue = pet?.isActive === false ? 'inactive' : 'active';

  return (
    <header className="pet-passport-header">
      <div className="pet-passport-header__identity">
        <h2>{pet?.name || 'Unnamed pet'}</h2>
        <StatusBadge status={statusValue} />
      </div>

      <dl className="pet-passport-header__meta">
        <div>
          <dt>Species</dt>
          <dd>{SPECIES_LABELS[pet?.species] || 'Unknown'}</dd>
        </div>
        <div>
          <dt>Breed</dt>
          <dd>{pet?.breed || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Pet ID</dt>
          <dd>{petId || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Passport code</dt>
          <dd className="pet-passport-code">{passportCode || 'Not yet issued'}</dd>
        </div>
      </dl>

      <div className="pet-passport-header__actions">
        <Link to={`/owner/pets/${petId}/edit`} className="btn btn--secondary">
          Edit Pet
        </Link>
        <Link to={`/owner/pets/${petId}/weights`} className="btn btn--secondary">
          Weight History
        </Link>
        <Link to={`/owner/pets/${petId}/vaccinations`} className="btn btn--secondary">
          Vaccinations
        </Link>
        <Link to={`/owner/pets/${petId}/health-roadmap`} className="btn btn--secondary">
          Health Roadmap
        </Link>
        <Link to="/owner/pets" className="btn btn--secondary">
          Back to My Pets
        </Link>
      </div>
    </header>
  );
}
