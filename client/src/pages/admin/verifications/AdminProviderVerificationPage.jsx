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
    404: 'This provider application was not found.',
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
  approve: { title: 'Approve provider?', message: 'This will activate the service provider account.' },
  reject: { title: 'Reject application?', message: 'This will reject the application and deactivate the account.' },
  suspend: { title: 'Suspend provider?', message: 'This will suspend the service provider account immediately.' },
};

export function AdminProviderVerificationPage() {
  const { providerId } = useParams();

  const [provider, setProvider] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [pendingAction, setPendingAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadProvider = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminVerificationService.getProvider(providerId);
      setProvider(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProvider();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providerId]);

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
        updated = await adminVerificationService.approveProvider(providerId);
        setSuccessMessage('Provider approved successfully.');
      } else if (pendingAction === 'reject') {
        updated = await adminVerificationService.rejectProvider(providerId, rejectionReason.trim());
        setSuccessMessage('Provider application rejected.');
      } else if (pendingAction === 'suspend') {
        updated = await adminVerificationService.suspendProvider(providerId);
        setSuccessMessage('Provider suspended.');
      }
      setProvider(updated);
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading provider application..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadProvider}
      />
    );
  }

  const isPending = provider.verificationStatus === 'pending';
  const isApproved = provider.verificationStatus === 'approved';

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
          <h2>Service Provider Application</h2>
          <p className="admin-page__id">{provider.providerId}</p>
        </div>
        <StatusBadge status={provider.verificationStatus} />
      </header>

      <AdminDetailSection
        title="Application Details"
        fields={[
          { label: 'Business Name', value: provider.businessName },
          { label: 'Provider Type', value: provider.providerType },
          { label: 'Registration Number', value: provider.registrationNumber },
          { label: 'Phone', value: provider.phone },
          { label: 'Description', value: provider.description },
          {
            label: 'Address',
            value: provider.address
              ? [
                  provider.address.addressLine1,
                  provider.address.city,
                  provider.address.district,
                  provider.address.country,
                ]
                  .filter(Boolean)
                  .join(', ')
              : null,
          },
        ]}
      />

      {provider.rejectionReason && (
        <AdminDetailSection
          title="Rejection Reason"
          fields={[{ label: 'Reason', value: provider.rejectionReason }]}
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
            <label htmlFor="provider-rejection-reason">Rejection reason</label>
            <textarea
              id="provider-rejection-reason"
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
