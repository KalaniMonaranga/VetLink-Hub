import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { adoptionApplicationService } from '../../services/adoptionApplicationService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ApplicationStatusBadge } from '../../components/marketplace/ApplicationStatusBadge';

const WITHDRAWABLE_STATUSES = ['submitted', 'under_review'];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to process this action.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to manage this application.',
    404: 'This application was not found.',
    409: error.message || 'This application can no longer be changed.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Something went wrong on our end. Please try again.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

const ANSWER_LABELS = {
  livingSituation: 'Living situation',
  hasOtherPets: 'Has other pets',
  otherPetsDetails: 'Other pets details',
  experienceWithPets: 'Experience with pets',
  reasonForAdoption: 'Reason for adoption',
  carePlan: 'Care plan',
};

export function OwnerAdoptionApplicationDetailsPage() {
  const { applicationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [isWithdrawDialogOpen, setIsWithdrawDialogOpen] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState(null);
  const withdrawInFlight = useRef(false);

  const loadApplication = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adoptionApplicationService.getMyApplication(applicationId);
      setApplication(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApplication();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  useEffect(() => {
    if (location.state?.applicationCreated) {
      setSuccessMessage('Application submitted successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleWithdrawConfirm = async () => {
    if (withdrawInFlight.current) return;
    withdrawInFlight.current = true;
    setIsWithdrawing(true);
    setWithdrawError(null);
    try {
      const updated = await adoptionApplicationService.withdrawApplication(applicationId);
      setApplication(updated);
      setIsWithdrawDialogOpen(false);
      setSuccessMessage('Application withdrawn successfully.');
    } catch (error) {
      setWithdrawError(friendlyErrorFor(error));
    } finally {
      setIsWithdrawing(false);
      withdrawInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading application details..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadApplication}
      />
    );
  }

  const canWithdraw = WITHDRAWABLE_STATUSES.includes(application.status);
  const answers = application.answers || {};

  return (
    <div className="owner-booking-details-page">
      <Link to="/owner/adoption-applications" className="pet-form__back-link">
        Back to My Applications
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="appointment-details-page__header">
        <div className="appointment-details-page__title">
          <h2>{application.adoptionListingSnapshot?.petName || 'Adoption Application'}</h2>
          <ApplicationStatusBadge status={application.status} />
        </div>
        <p className="appointment-details-page__id">{application.adoptionApplicationId}</p>
      </header>

      {application.rejectionReason && (
        <dl className="appointment-details-grid">
          <div>
            <dt>Rejection reason</dt>
            <dd>{application.rejectionReason}</dd>
          </div>
        </dl>
      )}

      <div className="provider-listing-details-page__description">
        <h3>Your answers</h3>
        <dl className="appointment-details-grid">
          {Object.entries(ANSWER_LABELS).map(([key, label]) =>
            answers[key] ? (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{typeof answers[key] === 'boolean' ? (answers[key] ? 'Yes' : 'No') : answers[key]}</dd>
              </div>
            ) : null
          )}
        </dl>
      </div>

      {canWithdraw && (
        <div className="pet-form__actions">
          <button type="button" className="btn btn--danger" onClick={() => setIsWithdrawDialogOpen(true)}>
            Withdraw Application
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={isWithdrawDialogOpen}
        title="Withdraw application?"
        message="This will withdraw your adoption application. This action cannot be undone."
        confirmLabel="Withdraw"
        cancelLabel="Keep Application"
        isProcessing={isWithdrawing}
        error={withdrawError}
        onConfirm={handleWithdrawConfirm}
        onCancel={() => {
          if (!isWithdrawing) setIsWithdrawDialogOpen(false);
        }}
      />
    </div>
  );
}
