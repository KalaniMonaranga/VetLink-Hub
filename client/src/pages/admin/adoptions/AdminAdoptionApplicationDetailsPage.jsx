import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminAdoptionService } from '../../../services/adminAdoptionService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access adoption moderation.',
    404: 'This adoption application was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this application right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function formatDateTime(value) {
  if (!value) return 'Not set';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Not set';
  return parsed.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function AdminAdoptionApplicationDetailsPage() {
  const { applicationId } = useParams();

  const [application, setApplication] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadApplication = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminAdoptionService.getAdoptionApplication(applicationId);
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

  if (isLoading) {
    return <AppLoader label="Loading adoption application..." />;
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

  return (
    <div className="admin-page">
      <Link to="/admin/adoptions/applications" className="pet-form__back-link">
        Back to Adoption Applications
      </Link>

      <header className="admin-page-header">
        <div>
          <h2>Adoption Application</h2>
          <p className="admin-page__id">{application.adoptionApplicationId}</p>
        </div>
        <StatusBadge status={application.status} />
      </header>

      <p className="pet-form__notice">
        Admin monitoring is read-only. Application decisions remain with the provider.
      </p>

      <AdminDetailSection
        title="Application Information"
        fields={[
          {
            label: 'Applicant',
            value: application.applicantSnapshot?.firstName
              ? `${application.applicantSnapshot.firstName} ${application.applicantSnapshot.lastName}`
              : 'Unknown',
          },
          { label: 'Submitted', value: formatDateTime(application.submittedAt) },
          { label: 'Reviewed', value: formatDateTime(application.reviewedAt) },
        ]}
      />

      {application.rejectionReason && (
        <AdminDetailSection
          title="Rejection Reason"
          fields={[{ label: 'Reason', value: application.rejectionReason }]}
        />
      )}
    </div>
  );
}
