import { useEffect, useState } from 'react';
import { providerAvailabilityService } from '../../services/providerAvailabilityService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DAY_OF_WEEK_OPTIONS } from '../../config/marketplaceConstants';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage availability.',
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

function normalizeWeeklyHours(weeklyHours) {
  return DAY_OF_WEEK_OPTIONS.map((day) => {
    const existing = (weeklyHours || []).find((entry) => entry.dayOfWeek === day.value);
    return {
      dayOfWeek: day.value,
      isEnabled: existing?.isEnabled ?? false,
      startTime: existing?.startTime || '09:00',
      endTime: existing?.endTime || '17:00',
    };
  });
}

export function ProviderAvailabilityPage() {
  const [availability, setAvailability] = useState(null);
  const [weeklyHours, setWeeklyHours] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [newClosureStart, setNewClosureStart] = useState('');
  const [newClosureEnd, setNewClosureEnd] = useState('');
  const [newClosureReason, setNewClosureReason] = useState('');
  const [closureError, setClosureError] = useState(null);
  const [isAddingClosure, setIsAddingClosure] = useState(false);

  const [pendingRemovalIndex, setPendingRemovalIndex] = useState(null);
  const [isRemovingClosure, setIsRemovingClosure] = useState(false);
  const [removeError, setRemoveError] = useState(null);

  const loadAvailability = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await providerAvailabilityService.getMyAvailability();
      setAvailability(result);
      setWeeklyHours(normalizeWeeklyHours(result?.weeklyHours));
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAvailability();
  }, []);

  const updateDay = (dayOfWeek, field, value) => {
    setWeeklyHours((prev) =>
      prev.map((entry) => (entry.dayOfWeek === dayOfWeek ? { ...entry, [field]: value } : entry))
    );
    setFieldErrors((prev) => {
      if (!prev[dayOfWeek]) return prev;
      const next = { ...prev };
      delete next[dayOfWeek];
      return next;
    });
  };

  const validateWeeklyHours = () => {
    const errors = {};
    weeklyHours.forEach((entry) => {
      if (!entry.isEnabled) return;
      if (!TIME_REGEX.test(entry.startTime) || !TIME_REGEX.test(entry.endTime)) {
        errors[entry.dayOfWeek] = 'Enter valid times in HH:mm format';
        return;
      }
      if (entry.startTime >= entry.endTime) {
        errors[entry.dayOfWeek] = 'End time must be after start time';
      }
    });
    return errors;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (isSaving) return;

    const errors = validateWeeklyHours();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSaving(true);
    setSaveError(null);
    setSuccessMessage('');
    try {
      const updated = await providerAvailabilityService.updateWeeklyHours(weeklyHours);
      setAvailability(updated);
      setWeeklyHours(normalizeWeeklyHours(updated?.weeklyHours));
      setSuccessMessage('Weekly hours saved successfully.');
    } catch (error) {
      setSaveError(friendlyErrorFor(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddClosure = async (event) => {
    event.preventDefault();
    if (isAddingClosure) return;

    if (!newClosureStart || !newClosureEnd) {
      setClosureError({ message: 'Start and end dates are required.' });
      return;
    }
    if (new Date(newClosureStart) > new Date(newClosureEnd)) {
      setClosureError({ message: 'End date must be on or after the start date.' });
      return;
    }

    setIsAddingClosure(true);
    setClosureError(null);
    try {
      const updated = await providerAvailabilityService.addClosurePeriod({
        startDate: newClosureStart,
        endDate: newClosureEnd,
        reason: newClosureReason.trim(),
      });
      setAvailability(updated);
      setNewClosureStart('');
      setNewClosureEnd('');
      setNewClosureReason('');
      setSuccessMessage('Closure period added successfully.');
    } catch (error) {
      setClosureError(friendlyErrorFor(error));
    } finally {
      setIsAddingClosure(false);
    }
  };

  const requestRemoveClosure = (index) => {
    setPendingRemovalIndex(index);
    setRemoveError(null);
  };

  const dismissRemoveClosure = () => {
    if (isRemovingClosure) return;
    setPendingRemovalIndex(null);
    setRemoveError(null);
  };

  const confirmRemoveClosure = async () => {
    if (pendingRemovalIndex === null || isRemovingClosure) return;
    setIsRemovingClosure(true);
    setRemoveError(null);
    try {
      const updated = await providerAvailabilityService.removeClosurePeriod(pendingRemovalIndex);
      setAvailability(updated);
      setPendingRemovalIndex(null);
      setSuccessMessage('Closure period removed successfully.');
    } catch (error) {
      setRemoveError(friendlyErrorFor(error));
    } finally {
      setIsRemovingClosure(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading your availability..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadAvailability}
      />
    );
  }

  return (
    <div className="provider-availability-page">
      <div className="provider-availability-page__header">
        <h2>Availability</h2>
        <p>Set your weekly working hours and any temporary closures. Bookings outside these hours will be rejected automatically.</p>
      </div>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <form className="availability-form" onSubmit={handleSave} noValidate>
        {saveError && (
          <ErrorMessage message={saveError.message} details={saveError.details} requestId={saveError.requestId} />
        )}

        <fieldset className="pet-form__section">
          <legend>Weekly working hours</legend>
          <div className="availability-week-grid">
            {weeklyHours.map((entry) => {
              const dayLabel =
                DAY_OF_WEEK_OPTIONS.find((option) => option.value === entry.dayOfWeek)?.label ||
                entry.dayOfWeek;
              return (
                <div className="availability-day-row" key={entry.dayOfWeek}>
                  <label className="availability-day-row__toggle">
                    <input
                      type="checkbox"
                      checked={entry.isEnabled}
                      onChange={(e) => updateDay(entry.dayOfWeek, 'isEnabled', e.target.checked)}
                    />
                    {dayLabel}
                  </label>
                  <div className="availability-day-row__times">
                    <input
                      type="time"
                      value={entry.startTime}
                      disabled={!entry.isEnabled}
                      onChange={(e) => updateDay(entry.dayOfWeek, 'startTime', e.target.value)}
                      aria-label={`${dayLabel} start time`}
                    />
                    <span aria-hidden="true">to</span>
                    <input
                      type="time"
                      value={entry.endTime}
                      disabled={!entry.isEnabled}
                      onChange={(e) => updateDay(entry.dayOfWeek, 'endTime', e.target.value)}
                      aria-label={`${dayLabel} end time`}
                    />
                  </div>
                  {fieldErrors[entry.dayOfWeek] && (
                    <span className="form-field__error">{fieldErrors[entry.dayOfWeek]}</span>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>

        <div className="pet-form__actions">
          <button type="submit" className="btn btn--primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Weekly Hours'}
          </button>
        </div>
      </form>

      <section className="availability-closures">
        <h3>Unavailable dates / temporary closures</h3>

        {(availability?.closurePeriods || []).length === 0 ? (
          <p className="pet-form__notice">No closure periods added.</p>
        ) : (
          <ul className="availability-closures__list">
            {availability.closurePeriods.map((closure, index) => (
              <li className="availability-closures__item" key={`${closure.startDate}-${index}`}>
                <div>
                  <span className="availability-closures__dates">
                    {String(closure.startDate).slice(0, 10)} to {String(closure.endDate).slice(0, 10)}
                  </span>
                  {closure.reason && <span className="availability-closures__reason">{closure.reason}</span>}
                </div>
                <button type="button" className="btn btn--danger" onClick={() => requestRemoveClosure(index)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className="availability-closure-form" onSubmit={handleAddClosure} noValidate>
          {closureError && (
            <ErrorMessage
              message={closureError.message}
              details={closureError.details}
              requestId={closureError.requestId}
            />
          )}
          <div className="pet-form__grid">
            <div className="form-field">
              <label htmlFor="closure-start">Start date</label>
              <input
                id="closure-start"
                type="date"
                value={newClosureStart}
                onChange={(e) => setNewClosureStart(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="closure-end">End date</label>
              <input
                id="closure-end"
                type="date"
                value={newClosureEnd}
                onChange={(e) => setNewClosureEnd(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="closure-reason">Reason (optional)</label>
              <input
                id="closure-reason"
                type="text"
                value={newClosureReason}
                onChange={(e) => setNewClosureReason(e.target.value)}
                maxLength={200}
              />
            </div>
          </div>
          <div className="pet-form__actions">
            <button type="submit" className="btn btn--secondary" disabled={isAddingClosure}>
              {isAddingClosure ? 'Adding...' : 'Add Closure Period'}
            </button>
          </div>
        </form>
      </section>

      <ConfirmDialog
        isOpen={pendingRemovalIndex !== null}
        title="Remove closure period?"
        message="This closure period will be removed and bookings may become possible for those dates again."
        confirmLabel="Remove"
        isProcessing={isRemovingClosure}
        error={removeError}
        onConfirm={confirmRemoveClosure}
        onCancel={dismissRemoveClosure}
      />
    </div>
  );
}
