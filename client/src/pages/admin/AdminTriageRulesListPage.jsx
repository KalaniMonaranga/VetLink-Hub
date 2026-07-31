import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminTriageRuleService } from '../../services/adminTriageRuleService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SPECIES_OPTIONS } from '../../config/triageConstants';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to manage triage rules.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load triage rules right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

const RISK_LEVEL_OPTIONS = ['low', 'moderate', 'high', 'critical'];

export function AdminTriageRulesListPage() {
  const [rules, setRules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [speciesFilter, setSpeciesFilter] = useState('');
  const [riskLevelFilter, setRiskLevelFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  const loadRules = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const filters = {};
      if (speciesFilter) filters.species = speciesFilter;
      if (riskLevelFilter) filters.riskLevel = riskLevelFilter;
      if (activeFilter) filters.isActive = activeFilter;

      const result = await adminTriageRuleService.listRules(filters);
      setRules(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speciesFilter, riskLevelFilter, activeFilter]);

  return (
    <div className="admin-triage-rules-page">
      <header className="admin-triage-rules-page__header">
        <h2>Triage Rules</h2>
        <Link to="/admin/triage-rules/new" className="btn btn--primary">
          Create Rule
        </Link>
      </header>

      <p className="triage-admin-warning" role="alert">
        Changes to triage rules can affect emergency urgency results. Rules should be reviewed by
        a qualified veterinary professional.
      </p>

      <div className="admin-triage-rules-page__filters">
        <div className="form-field">
          <label htmlFor="species-filter">Species</label>
          <select id="species-filter" value={speciesFilter} onChange={(e) => setSpeciesFilter(e.target.value)}>
            <option value="">All species</option>
            {SPECIES_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="risk-filter">Risk level</label>
          <select id="risk-filter" value={riskLevelFilter} onChange={(e) => setRiskLevelFilter(e.target.value)}>
            <option value="">All risk levels</option>
            {RISK_LEVEL_OPTIONS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="active-filter">Status</label>
          <select id="active-filter" value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>

      {isLoading && <AppLoader label="Loading triage rules..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={loadRules}
        />
      )}

      {!isLoading && !loadError && rules.length === 0 && (
        <EmptyState
          title="No triage rules found"
          message="Create a triage rule to start using the rule-based urgency engine."
          actionLabel="Create Rule"
          actionTo="/admin/triage-rules/new"
        />
      )}

      {!isLoading && !loadError && rules.length > 0 && (
        <ul className="admin-triage-rules-list">
          {rules.map((rule) => (
            <li key={rule.ruleId} className="admin-triage-rules-list__item">
              <Link to={`/admin/triage-rules/${rule.ruleId}`} className="admin-triage-rules-list__link">
                <div className="admin-triage-rules-list__header">
                  <span className="admin-triage-rules-list__title">{rule.title}</span>
                  <StatusBadge status={rule.isActive ? 'active' : 'inactive'} />
                </div>
                <span className="admin-triage-rules-list__meta">
                  {rule.riskLevel} • v{rule.version} • {rule.ruleId}
                  {rule.isRedFlag ? ' • red flag' : ''}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
