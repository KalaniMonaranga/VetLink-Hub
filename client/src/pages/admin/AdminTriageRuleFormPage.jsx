import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adminTriageRuleService } from '../../services/adminTriageRuleService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { SPECIES_OPTIONS } from '../../config/triageConstants';

const RISK_LEVEL_VALUES = ['low', 'moderate', 'high', 'critical'];

const ruleSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().optional(),
  symptomCodes: z.string().optional(),
  species: z.array(z.string()).optional(),
  minimumAgeMonths: z.union([z.number(), z.nan()]).optional(),
  maximumAgeMonths: z.union([z.number(), z.nan()]).optional(),
  pregnancyApplicable: z.boolean().optional(),
  chronicConditionCodes: z.string().optional(),
  riskLevel: z.enum(RISK_LEVEL_VALUES, { message: 'Select a risk level' }),
  score: z.union([z.number(), z.nan()]).refine((v) => !Number.isNaN(v) && v >= 0, 'Score must be a number of 0 or more'),
  isRedFlag: z.boolean().optional(),
  urgencyMessage: z.string().optional(),
  safeFirstAidGuidance: z.string().optional(),
  recommendedAction: z.string().optional(),
});

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the rule information and try again.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to manage triage rules.',
    404: 'Triage rule was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: Array.isArray(error.details) && error.details.length > 0 ? error.details.join(', ') : messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to save this rule right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

const toCsvArray = (value) =>
  (value || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

export function AdminTriageRuleFormPage() {
  const { ruleId } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(ruleId);

  const [isLoading, setIsLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      title: '',
      description: '',
      symptomCodes: '',
      species: [],
      pregnancyApplicable: false,
      chronicConditionCodes: '',
      riskLevel: 'moderate',
      score: 20,
      isRedFlag: false,
      urgencyMessage: '',
      safeFirstAidGuidance: '',
      recommendedAction: '',
    },
  });

  const selectedSpecies = watch('species') || [];

  useEffect(() => {
    if (!isEditMode) return;
    (async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const rule = await adminTriageRuleService.getRule(ruleId);
        reset({
          title: rule.title,
          description: rule.description || '',
          symptomCodes: (rule.symptomCodes || []).join(', '),
          species: rule.species || [],
          minimumAgeMonths: rule.minimumAgeMonths,
          maximumAgeMonths: rule.maximumAgeMonths,
          pregnancyApplicable: rule.pregnancyApplicable || false,
          chronicConditionCodes: (rule.chronicConditionCodes || []).join(', '),
          riskLevel: rule.riskLevel,
          score: rule.score,
          isRedFlag: rule.isRedFlag || false,
          urgencyMessage: rule.urgencyMessage || '',
          safeFirstAidGuidance: rule.safeFirstAidGuidance || '',
          recommendedAction: rule.recommendedAction || '',
        });
      } catch (error) {
        setLoadError(friendlyErrorFor(error));
      } finally {
        setIsLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruleId, isEditMode]);

  const toggleSpecies = (value) => {
    if (selectedSpecies.includes(value)) {
      setValue('species', selectedSpecies.filter((s) => s !== value));
    } else {
      setValue('species', [...selectedSpecies, value]);
    }
  };

  const onSubmit = async (values) => {
    setSubmitError(null);
    const payload = {
      title: values.title,
      description: values.description || undefined,
      symptomCodes: toCsvArray(values.symptomCodes),
      species: values.species || [],
      minimumAgeMonths: Number.isNaN(values.minimumAgeMonths) ? undefined : values.minimumAgeMonths,
      maximumAgeMonths: Number.isNaN(values.maximumAgeMonths) ? undefined : values.maximumAgeMonths,
      pregnancyApplicable: Boolean(values.pregnancyApplicable),
      chronicConditionCodes: toCsvArray(values.chronicConditionCodes),
      riskLevel: values.riskLevel,
      score: values.score,
      isRedFlag: Boolean(values.isRedFlag),
      urgencyMessage: values.urgencyMessage || undefined,
      safeFirstAidGuidance: values.safeFirstAidGuidance || undefined,
      recommendedAction: values.recommendedAction || undefined,
    };

    try {
      const rule = isEditMode
        ? await adminTriageRuleService.updateRule(ruleId, payload)
        : await adminTriageRuleService.createRule(payload);
      navigate(`/admin/triage-rules/${rule.ruleId}`, { replace: true });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading triage rule..." />;
  }

  if (loadError) {
    return <ErrorMessage message={loadError.message} details={loadError.details} requestId={loadError.requestId} />;
  }

  return (
    <div className="admin-triage-rule-form-page">
      <Link to="/admin/triage-rules" className="pet-form__back-link">
        Back to Triage Rules
      </Link>

      <h2>{isEditMode ? 'Create New Version' : 'Create Triage Rule'}</h2>

      <p className="triage-admin-warning" role="alert">
        Changes to triage rules can affect emergency urgency results. Rules should be reviewed by
        a qualified veterinary professional.
      </p>

      {isEditMode && (
        <p className="pet-form__notice">
          Saving will create a new version of this rule. The current version will be preserved
          and deactivated automatically.
        </p>
      )}

      <form className="admin-triage-rule-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-field">
          <label htmlFor="title">Title</label>
          <input id="title" {...register('title')} />
          {errors.title && <span className="form-field__error" role="alert">{errors.title.message}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="description">Description</label>
          <textarea id="description" rows={3} {...register('description')} />
        </div>

        <div className="form-field">
          <label htmlFor="symptomCodes">Symptom codes (comma-separated)</label>
          <input id="symptomCodes" {...register('symptomCodes')} placeholder="e.g. vomiting, lethargy" />
        </div>

        <fieldset className="triage-questionnaire__fieldset">
          <legend>Applicable species (leave empty for all species)</legend>
          <div className="triage-questionnaire__option-list">
            {SPECIES_OPTIONS.map((option) => (
              <label key={option.value} className="emergency-symptom-item">
                <input
                  type="checkbox"
                  checked={selectedSpecies.includes(option.value)}
                  onChange={() => toggleSpecies(option.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="triage-questionnaire__grid">
          <div className="form-field">
            <label htmlFor="minimumAgeMonths">Minimum age (months)</label>
            <input id="minimumAgeMonths" type="number" {...register('minimumAgeMonths', { valueAsNumber: true })} />
          </div>
          <div className="form-field">
            <label htmlFor="maximumAgeMonths">Maximum age (months)</label>
            <input id="maximumAgeMonths" type="number" {...register('maximumAgeMonths', { valueAsNumber: true })} />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="chronicConditionCodes">Chronic condition codes (comma-separated)</label>
          <input id="chronicConditionCodes" {...register('chronicConditionCodes')} placeholder="e.g. diabetes, heart_disease" />
        </div>

        <label className="emergency-symptom-item">
          <input type="checkbox" {...register('pregnancyApplicable')} />
          <span>Only applies when the pet is reported pregnant</span>
        </label>

        <div className="form-field">
          <label htmlFor="riskLevel">Risk level</label>
          <select id="riskLevel" {...register('riskLevel')}>
            {RISK_LEVEL_VALUES.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
          {errors.riskLevel && <span className="form-field__error" role="alert">{errors.riskLevel.message}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="score">Score</label>
          <input id="score" type="number" min="0" {...register('score', { valueAsNumber: true })} />
          {errors.score && <span className="form-field__error" role="alert">{errors.score.message}</span>}
        </div>

        <label className="emergency-symptom-item">
          <input type="checkbox" {...register('isRedFlag')} />
          <span>Treat as a red flag (always true for critical risk level)</span>
        </label>

        <div className="form-field">
          <label htmlFor="urgencyMessage">Urgency message shown to owners</label>
          <textarea id="urgencyMessage" rows={2} {...register('urgencyMessage')} />
        </div>

        <div className="form-field">
          <label htmlFor="safeFirstAidGuidance">Safe first-aid guidance</label>
          <textarea id="safeFirstAidGuidance" rows={3} {...register('safeFirstAidGuidance')} />
          <p className="add-weight-form__help">Never include medication names, dosages, or instructions to give medicine.</p>
        </div>

        <div className="form-field">
          <label htmlFor="recommendedAction">Recommended action</label>
          <textarea id="recommendedAction" rows={2} {...register('recommendedAction')} />
        </div>

        {submitError && (
          <ErrorMessage message={submitError.message} details={submitError.details} requestId={submitError.requestId} />
        )}

        <div className="appointment-booking-form__actions">
          <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEditMode ? 'Save New Version' : 'Create Rule'}
          </button>
        </div>
      </form>
    </div>
  );
}
