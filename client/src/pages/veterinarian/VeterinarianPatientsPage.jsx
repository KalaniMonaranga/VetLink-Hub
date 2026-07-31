import { useNavigate } from 'react-router-dom';
import { PatientLookupForm } from '../../components/medical-ledger/PatientLookupForm';

export function VeterinarianPatientsPage() {
  const navigate = useNavigate();

  const handleLookup = (petId) => {
    navigate(`/veterinarian/patients/${petId}`);
  };

  return (
    <div className="veterinarian-patients-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Patients</h2>
          <p>
            Look up a patient using the pet business ID. You can only access pets for which an
            owner has granted you active access.
          </p>
        </div>
      </div>

      <PatientLookupForm onLookup={handleLookup} />
    </div>
  );
}
