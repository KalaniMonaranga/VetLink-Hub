import { useId } from 'react';
import { RADIUS_OPTIONS_KM } from '../../utils/distanceUtils';

export function NearbyClinicFilters({ filters, onFiltersChange, onSubmit, isSearching, canSearch }) {
  const formId = useId();

  const updateFilter = (field, value) => {
    onFiltersChange({ ...filters, [field]: value });
  };

  return (
    <form
      className="nearby-clinic-filters"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="form-field">
        <label htmlFor={`${formId}-radius`}>Search Radius</label>
        <select
          id={`${formId}-radius`}
          value={filters.radiusKm}
          onChange={(e) => updateFilter('radiusKm', Number(e.target.value))}
        >
          {RADIUS_OPTIONS_KM.map((option) => (
            <option key={option} value={option}>
              {option} km
            </option>
          ))}
        </select>
      </div>

      <div className="checkbox-group" role="group" aria-label="Clinic filters">
        <label className="checkbox-group__item">
          <input
            type="checkbox"
            checked={filters.emergencyAvailable}
            onChange={(e) => updateFilter('emergencyAvailable', e.target.checked)}
          />
          Emergency Clinics Only
        </label>
        <label className="checkbox-group__item">
          <input
            type="checkbox"
            checked={filters.openNow}
            onChange={(e) => updateFilter('openNow', e.target.checked)}
          />
          Open Clinics Only
        </label>
        <label className="checkbox-group__item">
          <input
            type="checkbox"
            checked={filters.is24Hours}
            onChange={(e) => updateFilter('is24Hours', e.target.checked)}
          />
          24-Hour Clinics Only
        </label>
      </div>

      <button type="submit" className="btn btn--primary" disabled={isSearching || !canSearch}>
        {isSearching ? 'Searching...' : 'Find Nearby Clinics'}
      </button>
    </form>
  );
}
