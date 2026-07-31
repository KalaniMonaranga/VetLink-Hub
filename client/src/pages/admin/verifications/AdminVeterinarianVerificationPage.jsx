import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminVerificationService } from '../../../services/adminVerificationService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to process this action.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage this application.',
    404: 'This veterinarian application was not found.',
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

const ACTION_COPY = {
  approve: { title: 'Approve veterinarian?', message: 'This will activate the veterinarian account.' },
  reject: { title: 'Reject application?', message: 'This will reject the application and deactivate the account.' },
  suspend: { title: 'Suspend veterinarian?', message: 'This will suspend the veterinarian account immediately.' },
};

export function AdminVeterinarianVerificationPage() {
  const { veterinarianId } = useParams();

  const [veterinarian, setVeterinarian] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [pendingAction, setPendingAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadVeterinarian = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminVerificationService.getVeterinarian(veterinarianId);
      setVeterinarian(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVeterinarian();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [veterinarianId]);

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
    if (!pendingAction || isProcessing) return;

    if (pendingAction === 'reject' && !rejectionReason.trim()) {
      setActionError({ message: 'A rejection reason is required.' });
      return;
    }

    setIsProcessing(true);
    setActionError(null);
    try {
      let updated;
      if (pendingAction === 'approve') {
        updated = await adminVerificationService.approveVeterinarian(veterinarianId);
        setSuccessMessage('Veterinarian approved successfully.');
      } else if (pendingAction === 'reject') {
        updated = await adminVerificationService.rejectVeterinarian(veterinarianId, rejectionReason.trim());
        setSuccessMessage('Veterinarian application rejected.');
      } else if (pendingAction === 'suspend') {
        updated = await adminVerificationService.suspendVeterinarian(veterinarianId);
        setSuccessMessage('Veterinarian suspended.');
      }
      setVeterinarian(updated);
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading veterinarian application..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadVeterinarian}
      />
    );
  }

  const isPending = veterinarian.verificationStatus === 'pending';
  const isApproved = veterinarian.verificationStatus === 'approved';

  return (
    <div className="admin-page">
      <Link to="/admin/verifications" className="pet-form__back-link">
        Back to Verifications
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="admin-page-header">
        <div>
          <h2>Veterinarian Application</h2>
          <p className="admin-page__id">{veterinarian.veterinarianId}</p>
        </div>
        <StatusBadge status={veterinarian.verificationStatus} />
      </header>

      <AdminDetailSection
        title="Application Details"
        fields={[
          { label: 'Doctor Registration Number', value: veterinarian.doctorRegistrationNumber },
          { label: 'NIC', value: veterinarian.nic },
          { label: 'Specialization', value: veterinarian.specialization },
          { label: 'Years of Experience', value: veterinarian.yearsOfExperience },
          { label: 'Clinic Name', value: veterinarian.clinicName },
          { label: 'Clinic Address', value: veterinarian.clinicAddress },
          { label: 'Phone', value: veterinarian.phone },
          {
            label: 'Qualifications',
            value: Array.isArray(veterinarian.qualifications)
              ? veterinarian.qualifications.join(', ')
              : veterinarian.qualifications,
          },
        ]}
      />

      {veterinarian.rejectionReason && (
        <AdminDetailSection
          title="Rejection Reason"
          fields={[{ label: 'Reason', value: veterinarian.rejectionReason }]}
        />
      )}

      {isPending && (
        <div className="pet-form__actions">
          <button type="button" className="btn btn--primary" onClick={() => requestAction('approve')}>
            Approve
          </button>
          <button type="button" className="btn btn--danger" onClick={() => requestAction('reject')}>
            Reject
          </button>
        </div>
      )}

      {isApproved && (
        <div className="pet-form__actions">
          <button type="button" className="btn btn--danger" onClick={() => requestAction('suspend')}>
            Suspend
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={pendingAction ? ACTION_COPY[pendingAction].title : ''}
        message={pendingAction ? ACTION_COPY[pendingAction].message : ''}
        confirmLabel="Confirm"
        isProcessing={isProcessing}
        error={actionError}
        onConfirm={confirmAction}
        onCancel={dismissAction}
      >
        {pendingAction === 'reject' && (
          <div className="form-field">
            <label htmlFor="veterinarian-rejection-reason">Rejection reason</label>
            <textarea
              id="veterinarian-rejection-reason"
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
