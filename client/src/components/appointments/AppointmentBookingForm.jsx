import { useId, useState } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';
import { PetSelector } from './PetSelector';
import { ClinicSelector } from './ClinicSelector';
import { ClinicServiceSelector } from './ClinicServiceSelector';
import { AvailableSlotList } from './AvailableSlotList';
import { AppointmentReview } from './AppointmentReview';

const MAX_REASON_LENGTH = 500;

export function AppointmentBookingForm({
  pets,
  selectedPetId,
  onSelectPet,
  clinic,
  isClinicLoading,
  clinicError,
  onLookupClinic,
  availableServices,
  selectedService,
  onSelectService,
  selectedDate,
  onSelectDate,
  slots,
  isSlotsLoading,
  slotsError,
  selectedSlot,
  onSelectSlot,
  isSubmitting,
  submitError,
  onSubmit,
}) {
  const formId = useId();
  const [reason, setReason] = useState('');

  const selectedPet = pets.find((pet) => pet.petId === selectedPetId) || null;

  const canReview = Boolean(selectedPet && clinic && selectedService && selectedSlot);

  const missingSteps = [
    !selectedPet && 'select a pet',
    !clinic && 'look up a clinic',
    !selectedService && 'select a service',
    !selectedSlot && 'pick an available time',
  ].filter(Boolean);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting || !canReview) return;
    onSubmit({ reason: reason.trim() });
  };

  const todayIsoDate = () => new Date().toISOString().slice(0, 10);

  return (
    <form className="appointment-booking-form" onSubmit={handleSubmit} noValidate>
      <PetSelector pets={pets} selectedPetId={selectedPetId} onSelect={onSelectPet} />

      <ClinicSelector
        clinic={clinic}
        isLoading={isClinicLoading}
        error={clinicError}
        onLookup={onLookupClinic}
      />

      {clinic && (
        <ClinicServiceSelector
          services={availableServices}
          selectedService={selectedService}
          onSelect={onSelectService}
        />
      )}

      {clinic && selectedService && (
        <fieldset className="appointment-booking-step">
          <legend>Select Date and Available Time</legend>

          <div className="form-field">
            <label htmlFor={`${formId}-date`}>Date</label>
            <input
              id={`${formId}-date`}
              type="date"
              min={todayIsoDate()}
              value={selectedDate}
              onChange={(e) => onSelectDate(e.target.value)}
            />
          </div>

          {selectedDate && (
            <>
              {isSlotsLoading && <p>Loading available times...</p>}
              {!isSlotsLoading && slotsError && (
                <ErrorMessage
                  message={slotsError.message}
                  details={slotsError.details}
                  requestId={slotsError.requestId}
                />
              )}
              {!isSlotsLoading && !slotsError && (
                <AvailableSlotList slots={slots} selectedSlot={selectedSlot} onSelect={onSelectSlot} />
              )}
            </>
          )}
        </fieldset>
      )}

      {selectedSlot && (
        <fieldset className="appointment-booking-step">
          <legend>Visit Reason (optional)</legend>
          <div className="form-field">
            <label htmlFor={`${formId}-reason`}>Reason for visit</label>
            <textarea
              id={`${formId}-reason`}
              rows={3}
              value={reason}
              maxLength={MAX_REASON_LENGTH}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </fieldset>
      )}

      {canReview && (
        <AppointmentReview
          pet={selectedPet}
          clinic={clinic}
          service={selectedService}
          slot={selectedSlot}
          reason={reason.trim()}
        />
      )}

      {!canReview && selectedSlot && (
        <p className="appointment-booking-form__hint">
          Before you can submit, please {missingSteps.join(', ')}.
        </p>
      )}

      {submitError && (
        <ErrorMessage message={submitError.message} details={submitError.details} requestId={submitError.requestId} />
      )}

      {canReview && (
        <div className="appointment-booking-form__actions">
          <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit Appointment Request'}
          </button>
        </div>
      )}
    </form>
  );
}
