import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adoptionApplicationService } from '../../services/adoptionApplicationService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ApplicationStatusBadge } from '../../components/marketplace/ApplicationStatusBadge';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to process this action.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to manage this application.',
    404: 'This application was not found.',
    409: 'This application can no longer be changed. It may have already been approved, rejected, or another applicant was approved for this pet.',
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

export function ProviderAdoptionApplicationDetailsPage() {
  const { applicationId } = useParams();

  const [application, setApplication] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [pendingAction, setPendingAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const actionInFlight = useRef(false);

  const loadApplication = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adoptionApplicationService.getApplicationForProvider(applicationId);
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

  const requestAction = (action) => {
    setPendingAction(action);
    setRejectionReason('');
    setActionError(null);
  };

  const dismissAction = () => {
    if (isProcessing) return;
    setPendingAction(null);
    setActionError(null);
  };

  const confirmAction = async () => {
    if (!pendingAction || actionInFlight.current) return;

    if (pendingAction === 'reject' && !rejectionReason.trim()) {
      setActionError({ message: 'A rejection reason is required.' });
      return;
    }

    actionInFlight.current = true;
    setIsProcessing(true);
    setActionError(null);
    try {
      let updated;
      if (pendingAction === 'approve') updated = await adoptionApplicationService.approveApplication(applicationId);
      if (pendingAction === 'reject')
        updated = await adoptionApplicationService.rejectApplication(applicationId, rejectionReason.trim());
      setApplication(updated);
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
      if (error.status === 409) {
        await loadApplication();
      }
    } finally {
      setIsProcessing(false);
      actionInFlight.current = false;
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

  const canDecide = ['submitted', 'under_review'].includes(application.status);
  const answers = application.answers || {};

  return (
    <div className="provider-booking-details-page">
      <Link to="/provider/adoption-applications" className="pet-form__back-link">
        Back to Adoption Applications
      </Link>

      <header className="appointment-details-page__header">
        <div className="appointment-details-page__title">
          <h2>{application.adoptionListingSnapshot?.petName || 'Adoption Application'}</h2>
          <ApplicationStatusBadge status={application.status} />
        </div>
        <p className="appointment-details-page__id">{application.adoptionApplicationId}</p>
      </header>

      <dl className="appointment-details-grid">
        <div>
          <dt>Applicant</dt>
          <dd>
            {[application.applicantSnapshot?.firstName, application.applicantSnapshot?.lastName]
              .filter(Boolean)
              .join(' ') || 'Not provided'}
          </dd>
        </div>
        <div>
          <dt>Contact</dt>
          <dd>{application.applicantSnapshot?.phone || application.applicantSnapshot?.email || 'Not shared'}</dd>
        </div>
        {application.rejectionReason && (
          <div>
            <dt>Rejection reason</dt>
            <dd>{application.rejectionReason}</dd>
          </div>
        )}
      </dl>

      <div className="provider-listing-details-page__description">
        <h3>Application answers</h3>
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

      {canDecide && (
        <div className="pet-form__actions">
          <button type="button" className="btn btn--primary" onClick={() => requestAction('approve')}>
            Approve
          </button>
          <button type="button" className="btn btn--danger" onClick={() => requestAction('reject')}>
            Reject
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={pendingAction === 'approve' ? 'Approve application?' : 'Reject application?'}
        message={
          pendingAction === 'approve'
            ? 'This applicant will be approved. Any other active applications for this pet will be automatically rejected.'
            : 'This application will be rejected.'
        }
        confirmLabel={pendingAction === 'approve' ? 'Approve' : 'Reject'}
        isProcessing={isProcessing}
        error={actionError}
        onConfirm={confirmAction}
        onCancel={dismissAction}
      >
        {pendingAction === 'reject' && (
          <div className="form-field">
            <label htmlFor="application-rejection-reason">Rejection reason</label>
            <textarea
              id="application-rejection-reason"
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
