import { useId, useState } from 'react';
import { locationService } from '../../services/locationService';

/**
 * Manual "Search Address" form backed by the optional backend Nominatim
 * proxy. Intentionally has no debounced/keystroke-driven search — Nominatim's
 * public usage policy forbids autocomplete-style querying, so a result is
 * only fetched when the user explicitly submits the form.
 */
export function AddressSearchForm({ onResultSelected }) {
  const formId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isSearching) return;

    setIsSearching(true);
    setError('');
    setResults([]);

    try {
      const found = await locationService.searchAddress(trimmed);
      setResults(Array.isArray(found) ? found : []);
      if (!found || found.length === 0) {
        setError('No matching addresses found.');
      }
    } catch (err) {
      setError(err.message || 'Address search is currently unavailable. Use the map or enter coordinates manually.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="address-search-form">
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor={`${formId}-query`}>Address</label>
          <input
            id={`${formId}-query`}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Gampaha, Sri Lanka"
          />
        </div>
        <button type="submit" className="btn btn--secondary" disabled={isSearching || !query.trim()}>
          {isSearching ? 'Searching...' : 'Search Address'}
        </button>
      </form>

      {error && (
        <p className="address-search-form__status address-search-form__status--error" role="alert">
          {error}
        </p>
      )}

      {results.length > 0 && (
        <ul className="address-search-form__results">
          {results.map((result) => (
            <li key={result.placeId ?? result.displayName}>
              <button
                type="button"
                className="address-search-form__result"
                onClick={() => onResultSelected(result)}
              >
                {result.displayName}
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="address-search-form__attribution">
        Address search powered by{' '}
        <a href="https://nominatim.openstreetmap.org" target="_blank" rel="noreferrer">
          OpenStreetMap Nominatim
        </a>
        . Optional — the map still works if this is unavailable.
      </p>
    </div>
  );
}
