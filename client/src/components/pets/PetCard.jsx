import { Link } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge';
import { calculatePetAge } from '../../utils/petAge';

const SPECIES_LABELS = {
  dog: 'Dog',
  cat: 'Cat',
  bird: 'Bird',
  rabbit: 'Rabbit',
  other: 'Other',
};

const SEX_LABELS = {
  male: 'Male',
  female: 'Female',
  unknown: 'Unknown',
};

function formatWeight(weight) {
  if (!weight || typeof weight.value !== 'number') {
    return 'No weight recorded';
  }
  return `${weight.value} ${weight.unit || 'kg'}`;
}

export function PetCard({ pet, onDeleteRequest }) {
  const statusValue = pet.isActive === false ? 'inactive' : 'active';

  return (
    <article className="pet-card">
      <div className="pet-card__header">
        <h3>{pet.name || 'Unnamed pet'}</h3>
        <StatusBadge status={statusValue} />
      </div>

      <div className="pet-card__identity">
        <span className="pet-card__id">Pet ID: {pet.petId || 'Not provided'}</span>
        {pet.passportCode && (
          <span className="pet-card__passport-code">Passport: {pet.passportCode}</span>
        )}
      </div>

      <dl className="pet-card__details">
        <div>
          <dt>Species</dt>
          <dd>{SPECIES_LABELS[pet.species] || 'Unknown'}</dd>
        </div>
        <div>
          <dt>Breed</dt>
          <dd>{pet.breed || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Sex</dt>
          <dd>{SEX_LABELS[pet.sex] || 'Unknown'}</dd>
        </div>
        <div>
          <dt>Age</dt>
          <dd>{calculatePetAge(pet.dateOfBirth)}</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>{formatWeight(pet.weight)}</dd>
        </div>
      </dl>

      <div className="pet-card__actions">
        <Link to={`/owner/pets/${pet.petId}`} className="btn btn--secondary">
          View Passport
        </Link>
        <Link to={`/owner/pets/${pet.petId}/edit`} className="btn btn--secondary">
          Edit
        </Link>
        <Link to={`/owner/pets/${pet.petId}/weights`} className="btn btn--secondary">
          Weight History
        </Link>
        <button
          type="button"
          className="btn btn--danger"
          onClick={() => onDeleteRequest(pet)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
