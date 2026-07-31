import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adoptionApplicationService } from '../../services/adoptionApplicationService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { ApplicationStatusBadge } from '../../components/marketplace/ApplicationStatusBadge';
import { useAdoptionRealtime } from '../../hooks/useAdoptionRealtime';

const FILTERS = [
  { key: 'active', label: 'Active', statuses: ['submitted', 'under_review'] },
  { key: 'approved', label: 'Approved', statuses: ['approved'] },
  { key: 'closed', label: 'Closed', statuses: ['rejected', 'withdrawn'] },
  { key: 'all', label: 'All', statuses: null },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access adoption applications.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load applications right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function formatDate(value) {
  if (!value) return 'Not set';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Not set';
  return parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function ProviderAdoptionApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('active');

  const loadApplications = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adoptionApplicationService.listApplicationsForProvider();
      setApplications(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  useAdoptionRealtime(
    useCallback(() => {
      loadApplications();
    }, [])
  );

  const filteredApplications = useMemo(() => {
    const filter = FILTERS.find((f) => f.key === activeFilter);
    if (!filter?.statuses) return applications;
    return applications.filter((application) => filter.statuses.includes(application.status));
  }, [applications, activeFilter]);

  if (isLoading) {
    return <AppLoader label="Loading adoption applications..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadApplications}
      />
    );
  }

  return (
    <div className="provider-bookings-page">
      <div className="provider-bookings-page__header">
        <h2>Adoption Applications</h2>
        <p>Review applications submitted for your adoption listings.</p>
      </div>

      {applications.length === 0 ? (
        <EmptyState title="No applications yet" message="Applications for your adoption listings will appear here." />
      ) : (
        <>
          <div className="appointment-filter-tabs" role="tablist" aria-label="Filter applications">
            {FILTERS.map((filter) => (
              <button
                key={filter.key}
                type="button"
                role="tab"
                aria-selected={activeFilter === filter.key}
                className={`appointment-filter-tab${
                  activeFilter === filter.key ? ' appointment-filter-tab--active' : ''
                }`}
                onClick={() => setActiveFilter(filter.key)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {filteredApplications.length === 0 ? (
            <EmptyState title="No applications in this view" message="Try a different filter." />
          ) : (
            <div className="provider-listings-table" role="table" aria-label="Adoption applications">
              <div className="provider-listings-table__row provider-listings-table__row--head" role="row">
                <span role="columnheader">Pet</span>
                <span role="columnheader">Applicant</span>
                <span role="columnheader">Submitted</span>
                <span role="columnheader">Status</span>
                <span role="columnheader">Actions</span>
              </div>
              {filteredApplications.map((application) => (
                <div className="provider-listings-table__row" role="row" key={application.adoptionApplicationId}>
                  <span role="cell" data-label="Pet">{application.adoptionListingSnapshot?.petName || 'Pet'}</span>
                  <span role="cell" data-label="Applicant">
                    {[application.applicantSnapshot?.firstName, application.applicantSnapshot?.lastName]
                      .filter(Boolean)
                      .join(' ') || 'Applicant'}
                  </span>
                  <span role="cell" data-label="Submitted">
                    {formatDate(application.submittedAt || application.createdAt)}
                  </span>
                  <span role="cell" data-label="Status">
                    <ApplicationStatusBadge status={application.status} />
                  </span>
                  <span role="cell" data-label="Actions">
                    <Link
                      to={`/provider/adoption-applications/${application.adoptionApplicationId}`}
                      className="btn btn--secondary"
                    >
                      View
                    </Link>
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
