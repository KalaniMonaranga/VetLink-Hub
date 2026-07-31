import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { providerService } from '../../services/providerService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DashboardSection } from '../../components/dashboard/DashboardSection';
import { DashboardStatCard } from '../../components/dashboard/DashboardStatCard';
import { useVerificationRealtime } from '../../hooks/useVerificationRealtime';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access this provider area.',
    404: 'Provider profile information was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load the provider dashboard right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function ProviderDashboard() {
  const { user } = useAuth();

  const [provider, setProvider] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadDashboard = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const profile = await providerService.getMyProviderProfile();
      setProvider(profile);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useVerificationRealtime(
    useCallback(() => {
      loadDashboard();
    }, [])
  );

  if (isLoading) {
    return <AppLoader label="Loading your dashboard..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadDashboard}
      />
    );
  }

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'there';
  const verificationStatus = provider?.verificationStatus || 'pending';
  const isApproved = verificationStatus === 'approved';

  return (
    <div className="provider-dashboard">
      <header className="provider-dashboard__header">
        <div>
          <h2>Welcome, {displayName}</h2>
          <p>Service Provider</p>
        </div>
        <StatusBadge status={verificationStatus} />
      </header>

      {!isApproved && (
        <p className="pet-form__notice">
          {verificationStatus === 'rejected'
            ? 'Your verification was rejected. Review your submitted information or contact support.'
            : verificationStatus === 'suspended'
              ? 'Your account is currently suspended.'
              : 'Your account is awaiting administrator verification. Some actions remain unavailable until approved.'}
        </p>
      )}

      <DashboardSection title="Overview">
        <div className="provider-dashboard__grid">
          <DashboardStatCard
            label="Service Listings"
            value="Manage"
            description="Create and manage the services you offer."
          />
          <DashboardStatCard
            label="Service Bookings"
            value="Manage"
            description="Review and respond to booking requests."
          />
          <DashboardStatCard
            label="Adoption Listings"
            value="Manage"
            description="List pets available for adoption."
          />
          <DashboardStatCard
            label="Adoption Applications"
            value="Review"
            description="Review applications submitted by pet owners."
          />
          <DashboardStatCard
            label="Reviews"
            value="View"
            description="See feedback left by your customers."
          />
        </div>
      </DashboardSection>
    </div>
  );
}
