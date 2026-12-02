import { useId } from 'react';
import { LOCATION_VISIBILITY_OPTIONS } from '../../utils/providerLocationUtils';

export function ProviderLocationPrivacy({ value, onChange }) {
  const groupName = useId();

  return (
    <fieldset className="provider-location-privacy">
      <legend>Location Visibility</legend>
      <p className="pet-form__notice">
        Choose whether customers can view your exact business location, an approximate area, or no
        map location.
      </p>

      <div className="provider-location-privacy__options" role="radiogroup" aria-label="Location visibility">
        {LOCATION_VISIBILITY_OPTIONS.map((option) => (
          <label key={option.value} className="provider-location-privacy__option">
            <input
              type="radio"
              name={groupName}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>
              <strong>{option.label}</strong>
              <span className="provider-location-privacy__description">{option.description}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
