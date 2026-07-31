import { calculatePetAge } from '../../utils/petAge';

const SEX_LABELS = {
  male: 'Male',
  female: 'Female',
  unknown: 'Unknown',
};

function formatDate(value) {
  if (!value) return 'Not provided';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not provided';

  return date.toLocaleDateString();
}

function formatWeight(weight) {
  if (!weight || typeof weight.value !== 'number') {
    return 'No weight recorded';
  }
  return `${weight.value} ${weight.unit || 'kg'}`;
}

export function PetIdentitySection({ pet }) {
  return (
    <section className="pet-identity-section" aria-labelledby="pet-identity-heading">
      <h3 id="pet-identity-heading">Pet Identity</h3>

      <dl className="pet-identity-grid">
        <div>
          <dt>Name</dt>
          <dd>{pet?.name || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Species</dt>
          <dd>{pet?.species || 'Unknown'}</dd>
        </div>
        <div>
          <dt>Breed</dt>
          <dd>{pet?.breed || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Sex</dt>
          <dd>{SEX_LABELS[pet?.sex] || 'Unknown'}</dd>
        </div>
        <div>
          <dt>Date of birth</dt>
          <dd>{formatDate(pet?.dateOfBirth)}</dd>
        </div>
        <div>
          <dt>Age</dt>
          <dd>{calculatePetAge(pet?.dateOfBirth)}</dd>
        </div>
        <div>
          <dt>Colour</dt>
          <dd>{pet?.colour || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Microchip number</dt>
          <dd>{pet?.microchipNumber || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Current weight</dt>
          <dd>{formatWeight(pet?.weight)}</dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>{formatDate(pet?.createdAt)}</dd>
        </div>
        <div>
          <dt>Last updated</dt>
          <dd>{formatDate(pet?.updatedAt)}</dd>
        </div>
      </dl>
    </section>
  );
}
