import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminTriageRuleService } from '../../services/adminTriageRuleService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { StatusBadge } from '../../components/common/StatusBadge';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to manage triage rules.',
    404: 'Triage rule was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load version history right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function AdminTriageRuleVersionsPage() {
  const { ruleId } = useParams();

  const [versions, setVersions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadVersions = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminTriageRuleService.getRuleVersions(ruleId);
      setVersions(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVersions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruleId]);

  if (isLoading) {
    return <AppLoader label="Loading version history..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadVersions}
      />
    );
  }

  return (
    <div className="admin-triage-rule-versions-page">
      <Link to={`/admin/triage-rules/${ruleId}`} className="pet-form__back-link">
        Back to Rule Details
      </Link>

      <h2>Version History</h2>
      <p className="pet-form__notice">
        Historical versions are preserved unchanged and cannot be edited directly. Only the
        newest version is used for new assessments.
      </p>

      <ul className="admin-triage-rules-list">
        {versions.map((version) => (
          <li key={version.ruleId} className="admin-triage-rules-list__item">
            <Link to={`/admin/triage-rules/${version.ruleId}`} className="admin-triage-rules-list__link">
              <div className="admin-triage-rules-list__header">
                <span className="admin-triage-rules-list__title">Version {version.version}</span>
                <StatusBadge status={version.isActive ? 'active' : 'inactive'} />
              </div>
              <span className="admin-triage-rules-list__meta">
                {version.riskLevel} • {version.ruleId} • {new Date(version.createdAt).toLocaleDateString()}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
