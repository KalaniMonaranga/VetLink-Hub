import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { petService } from '../../services/petService';
import { weightRecordService } from '../../services/weightRecordService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { AddWeightForm } from '../../components/pets/AddWeightForm';
import { WeightHistoryList } from '../../components/pets/WeightHistoryList';

function friendlyLoadErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Unable to load this weight history.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to view this pet’s weight history.',
    404: 'Pet not found or you do not have access to this pet.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load weight history right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

function friendlyCreateErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the weight information and try again.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to add a weight record for this pet.',
    404: 'Pet not found or you do not have access to this pet.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to add the weight record right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

function formatDate(value) {
  if (!value) return 'Not provided';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not provided';

  return date.toLocaleDateString();
}

export function PetWeightPage() {
  const { petId } = useParams();

  const [pet, setPet] = useState(null);
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const submissionInFlight = useRef(false);

  const loadData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [petResult, recordsResult] = await Promise.all([
        petService.getPet(petId),
        weightRecordService.getWeightRecords(petId),
      ]);
      setPet(petResult);
      setRecords(recordsResult);
    } catch (error) {
      setLoadError(friendlyLoadErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  const handleCreateWeight = async (formData) => {
    if (submissionInFlight.current) return;
    submissionInFlight.current = true;
    setIsSubmitting(true);
    setCreateError(null);
    setSuccessMessage('');

    try {
      const payload = {
        weightKg: Number(formData.weightKg),
      };

      if (formData.recordedAt) {
        payload.recordedAt = formData.recordedAt;
      }

      if (formData.notes.trim()) {
        payload.notes = formData.notes.trim();
      }

      const created = await weightRecordService.createWeightRecord(petId, payload);
      setRecords((prev) => [...prev, created]);
      setSuccessMessage('Weight record added successfully.');
    } catch (error) {
      setCreateError(friendlyCreateErrorFor(error));
    } finally {
      setIsSubmitting(false);
      submissionInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading weight history..." />;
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

  const newestFirst = [...records].reverse();
  const latestRecord = records.length > 0 ? records[records.length - 1] : null;

  return (
    <div className="pet-weight-page">
      <Link to={`/owner/pets/${petId}`} className="pet-form__back-link">
        Back to Pet Passport
      </Link>

      <header className="pet-weight-page__header">
        <h2>Weight History</h2>
        <dl className="pet-identity-grid">
          <div>
            <dt>Pet name</dt>
            <dd>{pet?.name || 'Not provided'}</dd>
          </div>
          <div>
            <dt>Pet ID</dt>
            <dd>{pet?.petId || 'Not provided'}</dd>
          </div>
          <div>
            <dt>Current profile weight</dt>
            <dd>
              {pet?.weight && typeof pet.weight.value === 'number'
                ? `${pet.weight.value} ${pet.weight.unit || 'kg'}`
                : 'Not provided'}
            </dd>
          </div>
        </dl>
      </header>

      <section className="pet-weight-page__summary" aria-labelledby="weight-summary-heading">
        <h3 id="weight-summary-heading">Latest Recorded Weight</h3>
        {latestRecord ? (
          <dl className="pet-identity-grid">
            <div>
              <dt>Latest weight</dt>
              <dd>{latestRecord.weightKg} kg</dd>
            </div>
            <div>
              <dt>Latest recorded date</dt>
              <dd>{formatDate(latestRecord.recordedAt)}</dd>
            </div>
            <div>
              <dt>Total records</dt>
              <dd>{records.length}</dd>
            </div>
          </dl>
        ) : (
          <p>No weight history has been recorded yet.</p>
        )}
      </section>

      <p className="pet-weight-page__notice">
        Owner-recorded measurements remain unverified until reviewed through the appropriate
        veterinary process.
      </p>
      <p className="pet-weight-page__notice">
        Weight records are provided for tracking purposes and do not represent a veterinary
        diagnosis.
      </p>

      <section aria-labelledby="add-weight-heading">
        <h3 id="add-weight-heading">Add Weight Record</h3>
        <AddWeightForm onSubmit={handleCreateWeight} isSubmitting={isSubmitting} error={createError} />
      </section>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <section aria-labelledby="weight-history-heading">
        <h3 id="weight-history-heading">History</h3>
        {newestFirst.length > 0 ? (
          <WeightHistoryList records={newestFirst} />
        ) : (
          <EmptyState
            title="No weight records yet"
            message="Add the first weight measurement to begin tracking this pet's history."
          />
        )}
      </section>
    </div>
  );
}
