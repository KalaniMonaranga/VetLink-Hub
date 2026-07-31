import { formatUrgencyLabel } from '../../utils/emergencyLabels';

export function EmergencyRequestReview({ pet, urgency, symptoms, description, location }) {
  return (
    <fieldset className="appointment-booking-step">
      <legend>Review and Confirm</legend>

      <dl className="appointment-review">
        <div>
          <dt>Pet</dt>
          <dd>{pet?.name || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Your urgency assessment</dt>
          <dd>{formatUrgencyLabel(urgency)}</dd>
        </div>
        {symptoms.length > 0 && (
          <div>
            <dt>Symptoms</dt>
            <dd>{symptoms.join(', ')}</dd>
          </div>
        )}
        {description && (
          <div>
            <dt>Description</dt>
            <dd>{description}</dd>
          </div>
        )}
        <div>
          <dt>Location</dt>
          <dd>
            {location.addressText ||
              `${location.latitude}, ${location.longitude}`}
          </dd>
        </div>
      </dl>

      <p className="emergency-notice">
        This urgency level is your own assessment, not a veterinary diagnosis. It does not
        replace examination, diagnosis or treatment by a qualified veterinarian.
      </p>

      {(urgency === 'high' || urgency === 'critical') && (
        <p className="emergency-notice emergency-notice--urgent">
          If your pet is in immediate danger, contact an emergency veterinary clinic directly
          while completing this request.
        </p>
      )}
    </fieldset>
  );
}
