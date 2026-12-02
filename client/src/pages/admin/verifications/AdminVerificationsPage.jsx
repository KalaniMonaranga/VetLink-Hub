import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminVerificationService } from '../../../services/adminVerificationService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { useVerificationRealtime } from '../../../hooks/useVerificationRealtime';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access verification management.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load verification queues right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function AdminVerificationsPage() {
  const [veterinarians, setVeterinarians] = useState([]);
  const [providers, setProviders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadQueues = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [vets, provs] = await Promise.all([
        adminVerificationService.listPendingVeterinarians(),
        adminVerificationService.listPendingProviders(),
      ]);
      setVeterinarians(Array.isArray(vets) ? vets : []);
      setProviders(Array.isArray(provs) ? provs : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadQueues();
  }, []);

  useVerificationRealtime(
    useCallback(() => {
      loadQueues();
    }, [])
  );

  if (isLoading) {
    return <AppLoader label="Loading verification queues..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadQueues}
      />
    );
  }

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Verifications"
        description="Review pending veterinarian and service provider applications."
      />

      <section className="admin-page__section">
        <h3>Pending Veterinarians ({veterinarians.length})</h3>
        {veterinarians.length === 0 ? (
          <EmptyState title="No pending veterinarians" message="New applications will appear here." />
        ) : (
          <AdminDataTable
            caption="Pending veterinarian applications"
            columns={[
              { key: 'veterinarianId', label: 'ID' },
              { key: 'clinicName', label: 'Clinic Name' },
              {
                key: 'status',
                label: 'Status',
                render: (row) => <StatusBadge status={row.verificationStatus} />,
              },
              {
                key: 'actions',
                label: 'Actions',
                render: (row) => (
                  <Link
                    className="btn btn--secondary btn--small"
                    to={`/admin/verifications/veterinarians/${row.veterinarianId}`}
                  >
                    Review
                  </Link>
                ),
              },
            ]}
            rows={veterinarians.map((v) => ({ id: v.veterinarianId, ...v }))}
            getRowLink={(row) => `/admin/verifications/veterinarians/${row.veterinarianId}`}
          />
        )}
      </section>

      <section className="admin-page__section">
        <h3>Pending Service Providers ({providers.length})</h3>
        {providers.length === 0 ? (
          <EmptyState title="No pending providers" message="New applications will appear here." />
        ) : (
          <AdminDataTable
            caption="Pending service provider applications"
            columns={[
              { key: 'providerId', label: 'ID' },
              { key: 'businessName', label: 'Business Name' },
              { key: 'providerType', label: 'Type' },
              {
                key: 'status',
                label: 'Status',
                render: (row) => <StatusBadge status={row.verificationStatus} />,
              },
              {
                key: 'actions',
                label: 'Actions',
                render: (row) => (
                  <Link
                    className="btn btn--secondary btn--small"
                    to={`/admin/verifications/providers/${row.providerId}`}
                  >
                    Review
                  </Link>
                ),
              },
            ]}
            rows={providers.map((p) => ({ id: p.providerId, ...p }))}
            getRowLink={(row) => `/admin/verifications/providers/${row.providerId}`}
          />
        )}
      </section>

      <p className="admin-page__note">
        Looking for clinic verification? See <Link to="/admin/clinics">Clinic Verification</Link>.
      </p>
    </div>
  );
}
