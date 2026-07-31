import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminUserService } from '../../../services/adminUserService';
import { useAuth } from '../../../context/AuthContext';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';
import { ROLE_LABELS } from '../../../config/roles';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to process this action.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage this user.',
    404: 'This user was not found.',
    409: error.message || 'This account status change is not allowed.',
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

export function AdminUserDetailsPage() {
  const { userId } = useParams();
  const { user: currentAdmin } = useAuth();

  const [user, setUser] = useState(null);
  const [profileSummary, setProfileSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [pendingAction, setPendingAction] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadUser = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminUserService.getUser(userId);
      setUser(result.user);
      setProfileSummary(result.profileSummary);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const requestAction = (action) => {
    setPendingAction(action);
    setSuspendReason('');
    setActionError(null);
  };

  const dismissAction = () => {
    if (isProcessing) return;
    setPendingAction(null);
    setActionError(null);
  };

  const confirmAction = async () => {
    if (!pendingAction || isProcessing) return;

    if (pendingAction === 'suspend' && !suspendReason.trim()) {
      setActionError({ message: 'A suspension reason is required.' });
      return;
    }

    setIsProcessing(true);
    setActionError(null);
    try {
      let updated;
      if (pendingAction === 'suspend') {
        updated = await adminUserService.suspendUser(userId, suspendReason.trim());
        setSuccessMessage('User suspended successfully.');
      } else if (pendingAction === 'reactivate') {
        updated = await adminUserService.reactivateUser(userId);
        setSuccessMessage('User reactivated successfully.');
      }
      setUser(updated);
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading user details..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadUser}
      />
    );
  }

  const isSelf = currentAdmin?.userId === user.userId;
  const isSuspended = user.accountStatus === 'suspended';

  return (
    <div className="admin-page">
      <Link to="/admin/users" className="pet-form__back-link">
        Back to Users
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="admin-page-header">
        <div>
          <h2>
            {user.firstName} {user.lastName}
          </h2>
          <p className="admin-page__id">{user.userId}</p>
        </div>
        <StatusBadge status={user.accountStatus} />
      </header>

      <AdminDetailSection
        title="Account Information"
        fields={[
          { label: 'Email', value: user.email },
          { label: 'Phone', value: user.phone },
          { label: 'Role', value: ROLE_LABELS[user.role] || user.role },
          { label: 'Email Verified', value: user.isEmailVerified ? 'Yes' : 'No' },
          {
            label: 'Registered',
            value: user.createdAt ? new Date(user.createdAt).toLocaleDateString() : null,
          },
          {
            label: 'Last Login',
            value: user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never',
          },
        ]}
      />

      {profileSummary && user.role === 'owner' && (
        <AdminDetailSection title="Owner Summary" fields={[{ label: 'Pets', value: profileSummary.petCount }]} />
      )}

      {profileSummary && user.role === 'veterinarian' && (
        <AdminDetailSection
          title="Veterinarian Profile"
          fields={[
            { label: 'Veterinarian ID', value: profileSummary.veterinarianId },
            { label: 'Verification Status', value: profileSummary.verificationStatus },
            { label: 'Clinic Name', value: profileSummary.clinicName },
          ]}
        />
      )}

      {profileSummary && user.role === 'service_provider' && (
        <AdminDetailSection
          title="Provider Profile"
          fields={[
            { label: 'Provider ID', value: profileSummary.providerId },
            { label: 'Verification Status', value: profileSummary.verificationStatus },
            { label: 'Business Name', value: profileSummary.businessName },
            { label: 'Provider Type', value: profileSummary.providerType },
          ]}
        />
      )}

      {isSelf ? (
        <p className="pet-form__notice">You cannot suspend your own account.</p>
      ) : (
        <div className="pet-form__actions">
          {!isSuspended && (
            <button type="button" className="btn btn--danger" onClick={() => requestAction('suspend')}>
              Suspend Account
            </button>
          )}
          {isSuspended && (
            <button type="button" className="btn btn--primary" onClick={() => requestAction('reactivate')}>
              Reactivate Account
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={pendingAction === 'suspend' ? 'Suspend user account?' : 'Reactivate user account?'}
        message={
          pendingAction === 'suspend'
            ? 'This will immediately block the user from accessing the platform.'
            : 'This will restore the user\'s access to the platform.'
        }
        confirmLabel="Confirm"
        isProcessing={isProcessing}
        error={actionError}
        onConfirm={confirmAction}
        onCancel={dismissAction}
      >
        {pendingAction === 'suspend' && (
          <div className="form-field">
            <label htmlFor="user-suspend-reason">Suspension reason</label>
            <textarea
              id="user-suspend-reason"
              rows={3}
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
