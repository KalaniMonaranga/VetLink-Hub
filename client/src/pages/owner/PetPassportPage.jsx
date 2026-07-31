import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { petService } from '../../services/petService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { PetPassportHeader } from '../../components/pets/PetPassportHeader';
import { PetIdentitySection } from '../../components/pets/PetIdentitySection';
import { PetHealthSummary } from '../../components/pets/PetHealthSummary';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Unable to load this Pet Passport.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to view this Pet Passport.',
    404: 'Pet not found or you do not have access to this Pet Passport.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load the Pet Passport right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function PetPassportPage() {
  const { petId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [pet, setPet] = useState(null);
  const [passport, setPassport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [petResult, passportResult] = await Promise.all([
        petService.getPet(petId),
        petService.getPetPassport(petId),
      ]);
      setPet(petResult);
      setPassport(passportResult);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  useEffect(() => {
    if (location.state?.petCreated) {
      setSuccessMessage('Pet created successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.petUpdated) {
      setSuccessMessage('Pet information updated successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleCopyPassportCode = async () => {
    const code = passport?.pet?.passportCode;
    if (!code || !navigator.clipboard) return;

    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('');
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading Pet Passport..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadData}
      />
    );
  }

  return (
    <div className="pet-passport-page">
      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <PetPassportHeader pet={pet} passportCode={passport?.pet?.passportCode} />

      <div className="pet-passport-page__actions">
        <Link to={`/owner/pets/${petId}/emergency-triage`} className="btn btn--secondary">
          Get an Urgency Assessment
        </Link>
      </div>

      {passport?.pet?.passportCode && navigator.clipboard && (
        <div className="pet-passport-page__copy">
          <button type="button" className="btn btn--secondary" onClick={handleCopyPassportCode}>
            Copy Passport Code
          </button>
          {copyStatus && (
            <span role="status" className="pet-passport-page__copy-status">
              {copyStatus}
            </span>
          )}
        </div>
      )}

      <PetIdentitySection pet={pet} />

      <PetHealthSummary pet={pet} medicalSummary={passport?.medicalSummary} />
    </div>
  );
}
