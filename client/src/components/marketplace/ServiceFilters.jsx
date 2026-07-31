import { SERVICE_CATEGORY_OPTIONS, SUPPORTED_SPECIES_OPTIONS } from '../../config/marketplaceConstants';

export function ServiceFilters({ filters, onChange, onSubmit }) {
  const update = (field, value) => {
    onChange({ ...filters, [field]: value });
  };

  return (
    <form
      className="marketplace-filters"
      role="search"
      aria-label="Filter services"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="form-field">
        <label htmlFor="service-filter-search">Search</label>
        <input
          id="service-filter-search"
          type="text"
          value={filters.search || ''}
          onChange={(e) => update('search', e.target.value)}
          placeholder="Search by title or description"
        />
      </div>

      <div className="form-field">
        <label htmlFor="service-filter-category">Category</label>
        <select
          id="service-filter-category"
          value={filters.category || ''}
          onChange={(e) => update('category', e.target.value)}
        >
          <option value="">All categories</option>
          {SERVICE_CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor="service-filter-species">Species</label>
        <select
          id="service-filter-species"
          value={filters.species || ''}
          onChange={(e) => update('species', e.target.value)}
        >
          <option value="">All species</option>
          {SUPPORTED_SPECIES_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor="service-filter-city">City</label>
        <input
          id="service-filter-city"
          type="text"
          value={filters.city || ''}
          onChange={(e) => update('city', e.target.value)}
        />
      </div>

      <div className="form-field">
        <label htmlFor="service-filter-sort">Sort by</label>
        <select
          id="service-filter-sort"
          value={filters.sort || 'newest'}
          onChange={(e) => update('sort', e.target.value)}
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <button type="submit" className="btn btn--primary marketplace-filters__submit">
        Apply Filters
      </button>
    </form>
  );
}
