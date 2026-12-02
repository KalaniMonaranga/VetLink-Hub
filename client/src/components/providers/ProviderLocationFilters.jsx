import { useId } from 'react';
import { RADIUS_OPTIONS_KM } from '../../utils/distanceUtils';
import { SERVICE_CATEGORY_OPTIONS } from '../../config/marketplaceConstants';

export function ProviderLocationFilters({ filters, onFiltersChange, onSubmit, isSearching, canSearch }) {
  const formId = useId();

  const updateFilter = (field, value) => {
    onFiltersChange({ ...filters, [field]: value });
  };

  return (
    <form
      className="provider-location-filters"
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

      <div className="form-field">
        <label htmlFor={`${formId}-category`}>Category</label>
        <select
          id={`${formId}-category`}
          value={filters.category}
          onChange={(e) => updateFilter('category', e.target.value)}
        >
          <option value="">All Services</option>
          {SERVICE_CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="checkbox-group" role="group" aria-label="Provider filters">
        <label className="checkbox-group__item">
          <input
            type="checkbox"
            checked={filters.mobileService}
            onChange={(e) => updateFilter('mobileService', e.target.checked)}
          />
          Mobile Services Only
        </label>
        <label className="checkbox-group__item">
          <input
            type="checkbox"
            checked={filters.availableOnly}
            onChange={(e) => updateFilter('availableOnly', e.target.checked)}
          />
          Available Providers Only
        </label>
      </div>

      <button type="submit" className="btn btn--primary" disabled={isSearching || !canSearch}>
        {isSearching ? 'Searching...' : 'Find Providers'}
      </button>
    </form>
  );
}
