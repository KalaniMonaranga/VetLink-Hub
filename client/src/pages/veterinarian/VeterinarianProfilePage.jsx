import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { veterinarianService } from '../../services/veterinarianService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { VeterinarianProfileSummary } from '../../components/veterinarian/VeterinarianProfileSummary';
import { VerificationStatusPanel } from '../../components/veterinarian/VerificationStatusPanel';
import { ClinicAssociationSummary } from '../../components/veterinarian/ClinicAssociationSummary';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Unable to load veterinarian information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access this veterinarian area.',
    404: 'Veterinarian profile information was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load the veterinarian dashboard right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function VeterinarianProfilePage() {
  const { user } = useAuth();

  const [veterinarian, setVeterinarian] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadProfile = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const profile = await veterinarianService.getMyVeterinarianProfile();
      setVeterinarian(profile);

      if (profile.verificationStatus === 'approved') {
        try {
          const clinicResult = await veterinarianService.getMyClinics();
          setClinics(Array.isArray(clinicResult) ? clinicResult : []);
        } catch {
          setClinics([]);
        }
      } else {
        setClinics([]);
      }
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  if (isLoading) {
    return <AppLoader label="Loading your profile..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadProfile}
      />
    );
  }

  return (
    <div className="veterinarian-profile-page">
      <div className="owner-emergency-page__header">
        <h2>My Profile</h2>
        <p>View your veterinarian profile, verification status and clinic associations.</p>
      </div>

      <VerificationStatusPanel veterinarian={veterinarian} />

      <VeterinarianProfileSummary veterinarian={veterinarian} user={user} />

      <section aria-labelledby="veterinarian-clinics-heading">
        <div className="veterinarian-profile-page__clinics-header">
          <h3 id="veterinarian-clinics-heading">Clinic Associations</h3>
          {veterinarian?.verificationStatus === 'approved' && (
            <Link to="/veterinarian/clinics/new" className="btn btn--secondary">
              Register Clinic
            </Link>
          )}
        </div>
        <ClinicAssociationSummary clinics={clinics} />
      </section>
    </div>
  );
}
