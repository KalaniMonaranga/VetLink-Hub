import { calculatePetAge } from '../../utils/petAge';

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

export function PatientSummary({ pet }) {
  if (!pet) {
    return null;
  }

  const age = calculatePetAge(pet.dateOfBirth);
  const dob = formatDate(pet.dateOfBirth);

  return (
    <section className="patient-summary" aria-labelledby="patient-summary-heading">
      <h3 id="patient-summary-heading">{pet.name}</h3>

      <dl className="patient-summary__grid">
        <div>
          <dt>Pet ID</dt>
          <dd>{pet.petId}</dd>
        </div>
        <div>
          <dt>Species</dt>
          <dd>{pet.species || 'Unknown'}</dd>
        </div>
        {pet.breed && (
          <div>
            <dt>Breed</dt>
            <dd>{pet.breed}</dd>
          </div>
        )}
        {pet.sex && (
          <div>
            <dt>Sex</dt>
            <dd>{pet.sex}</dd>
          </div>
        )}
        {dob && (
          <div>
            <dt>Date of birth</dt>
            <dd>{dob}</dd>
          </div>
        )}
        <div>
          <dt>Age</dt>
          <dd>{age}</dd>
        </div>
        {pet.microchipNumber && (
          <div>
            <dt>Microchip number</dt>
            <dd>{pet.microchipNumber}</dd>
          </div>
        )}
      </dl>

      <p className="owner-reported-notice">
        This patient summary is drawn from the most recent medical record on file and may not
        reflect the pet&apos;s current owner-reported information.
      </p>
    </section>
  );
}
