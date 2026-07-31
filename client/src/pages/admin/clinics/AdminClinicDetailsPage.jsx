import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminClinicService } from '../../../services/adminClinicService';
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
    403: 'Your account cannot manage this clinic.',
    404: 'This clinic was not found.',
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
  approve: { title: 'Approve clinic?', message: 'This clinic will be verified and become active on the platform.' },
  reject: { title: 'Reject clinic?', message: 'This will reject the clinic application.' },
  suspend: { title: 'Suspend clinic?', message: 'This will suspend the clinic and mark it temporarily closed.' },
  reactivate: { title: 'Reactivate clinic?', message: 'This will restore the clinic\'s approved status.' },
};

export function AdminClinicDetailsPage() {
  const { clinicId } = useParams();

  const [clinic, setClinic] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [pendingAction, setPendingAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadClinic = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminClinicService.getClinic(clinicId);
      setClinic(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClinic();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clinicId]);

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
      if (pendingAction === 'approve') updated = await adminClinicService.approveClinic(clinicId);
      if (pendingAction === 'reject') updated = await adminClinicService.rejectClinic(clinicId, rejectionReason.trim());
      if (pendingAction === 'suspend') updated = await adminClinicService.suspendClinic(clinicId);
      if (pendingAction === 'reactivate') updated = await adminClinicService.reactivateClinic(clinicId);
      setClinic(updated);
      setSuccessMessage('Clinic updated successfully.');
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading clinic details..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadClinic}
      />
    );
  }

  const { verificationStatus } = clinic;

  return (
    <div className="admin-page">
      <Link to="/admin/clinics/all" className="pet-form__back-link">
        Back to Clinics
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="admin-page-header">
        <div>
          <h2>{clinic.name}</h2>
          <p className="admin-page__id">{clinic.clinicId}</p>
        </div>
        <div className="admin-page-header__badges">
          <StatusBadge status={clinic.verificationStatus} />
          <StatusBadge status={clinic.operationalStatus} />
        </div>
      </header>

      <AdminDetailSection
        title="Clinic Information"
        fields={[
          { label: 'Registration Number', value: clinic.registrationNumber },
          { label: 'Phone', value: clinic.phone },
          { label: 'Email', value: clinic.email },
          { label: 'Emergency Available', value: clinic.emergencyAvailable ? 'Yes' : 'No' },
          { label: '24 Hours', value: clinic.is24Hours ? 'Yes' : 'No' },
          { label: 'Capacity Status', value: clinic.capacityStatus },
          {
            label: 'Address',
            value: clinic.address
              ? [clinic.address.addressLine1, clinic.address.city, clinic.address.district]
                  .filter(Boolean)
                  .join(', ')
              : null,
          },
          {
            label: 'Coordinates',
            value: clinic.location?.coordinates
              ? `${clinic.location.coordinates[1]}, ${clinic.location.coordinates[0]}`
              : null,
          },
          {
            label: 'Supported Species',
            value: Array.isArray(clinic.supportedSpecies) ? clinic.supportedSpecies.join(', ') : null,
          },
          { label: 'Services', value: Array.isArray(clinic.services) ? clinic.services.join(', ') : null },
        ]}
      />

      {Array.isArray(clinic.openingHours) && clinic.openingHours.length > 0 && (
        <AdminDetailSection title="Opening Hours">
          <ul className="admin-list">
            {clinic.openingHours.map((entry) => (
              <li key={entry.dayOfWeek}>
                {entry.dayOfWeek}: {entry.isClosed ? 'Closed' : `${entry.openTime} - ${entry.closeTime}`}
              </li>
            ))}
          </ul>
        </AdminDetailSection>
      )}

      {clinic.rejectionReason && (
        <AdminDetailSection
          title="Rejection Reason"
          fields={[{ label: 'Reason', value: clinic.rejectionReason }]}
        />
      )}

      <div className="pet-form__actions">
        {verificationStatus === 'pending' && (
          <>
            <button type="button" className="btn btn--primary" onClick={() => requestAction('approve')}>
              Approve
            </button>
            <button type="button" className="btn btn--danger" onClick={() => requestAction('reject')}>
              Reject
            </button>
          </>
        )}
        {verificationStatus === 'approved' && (
          <button type="button" className="btn btn--danger" onClick={() => requestAction('suspend')}>
            Suspend
          </button>
        )}
        {verificationStatus === 'suspended' && (
          <button type="button" className="btn btn--primary" onClick={() => requestAction('reactivate')}>
            Reactivate
          </button>
        )}
      </div>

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
            <label htmlFor="clinic-rejection-reason">Rejection reason</label>
            <textarea
              id="clinic-rejection-reason"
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
