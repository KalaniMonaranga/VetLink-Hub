import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
    return { ...error, message: 'Unable to load this rule right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function AdminTriageRuleDetailsPage() {
  const { ruleId } = useParams();
  const navigate = useNavigate();

  const [rule, setRule] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState(null);

  const loadRule = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminTriageRuleService.getRule(ruleId);
      setRule(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruleId]);

  const handleToggleActive = async () => {
    setIsToggling(true);
    setToggleError(null);
    try {
      const updated = rule.isActive
        ? await adminTriageRuleService.deactivateRule(ruleId)
        : await adminTriageRuleService.activateRule(ruleId);
      setRule(updated);
    } catch (error) {
      setToggleError(friendlyErrorFor(error));
    } finally {
      setIsToggling(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading triage rule..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadRule}
      />
    );
  }

  return (
    <div className="admin-triage-rule-details-page">
      <Link to="/admin/triage-rules" className="pet-form__back-link">
        Back to Triage Rules
      </Link>

      <header className="admin-triage-rules-page__header">
        <h2>{rule.title}</h2>
        <StatusBadge status={rule.isActive ? 'active' : 'inactive'} />
      </header>

      <p className="triage-admin-warning" role="alert">
        Changes to triage rules can affect emergency urgency results. Rules should be reviewed by
        a qualified veterinary professional.
      </p>

      <dl className="pet-identity-grid">
        <div>
          <dt>Rule ID</dt>
          <dd>{rule.ruleId}</dd>
        </div>
        <div>
          <dt>Version</dt>
          <dd>{rule.version}</dd>
        </div>
        <div>
          <dt>Risk level</dt>
          <dd>{rule.riskLevel}</dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd>{rule.score}</dd>
        </div>
        <div>
          <dt>Red flag</dt>
          <dd>{rule.isRedFlag ? 'Yes' : 'No'}</dd>
        </div>
        <div>
          <dt>Species</dt>
          <dd>{(rule.species || []).join(', ') || 'All species'}</dd>
        </div>
        <div>
          <dt>Symptom codes</dt>
          <dd>{(rule.symptomCodes || []).join(', ') || 'None'}</dd>
        </div>
        <div>
          <dt>Description</dt>
          <dd>{rule.description || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Urgency message</dt>
          <dd>{rule.urgencyMessage || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Safe first-aid guidance</dt>
          <dd>{rule.safeFirstAidGuidance || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Recommended action</dt>
          <dd>{rule.recommendedAction || 'Not provided'}</dd>
        </div>
      </dl>

      <p className="triage-admin-disclaimer">{rule.disclaimer}</p>

      {toggleError && (
        <ErrorMessage message={toggleError.message} details={toggleError.details} requestId={toggleError.requestId} />
      )}

      <div className="appointment-booking-form__actions">
        <button type="button" className="btn btn--secondary" onClick={() => navigate(`/admin/triage-rules/${ruleId}/edit`)}>
          Create New Version
        </button>
        <Link to={`/admin/triage-rules/${ruleId}/versions`} className="btn btn--secondary">
          View Version History
        </Link>
        <button type="button" className="btn btn--secondary" onClick={handleToggleActive} disabled={isToggling}>
          {isToggling ? 'Updating...' : rule.isActive ? 'Deactivate' : 'Activate'}
        </button>
      </div>
    </div>
  );
}
