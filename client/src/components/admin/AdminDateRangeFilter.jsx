import { useState } from 'react';

const MAX_RANGE_DAYS = 366;

export function AdminDateRangeFilter({ startDate, endDate, onChange, onApply }) {
  const [error, setError] = useState('');

  const handleApply = () => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (start > end) {
        setError('Start date must be before end date.');
        return;
      }
      const rangeDays = (end - start) / (1000 * 60 * 60 * 24);
      if (rangeDays > MAX_RANGE_DAYS) {
        setError(`Date range cannot exceed ${MAX_RANGE_DAYS} days.`);
        return;
      }
    }
    setError('');
    onApply?.();
  };

  return (
    <div className="admin-date-range-filter">
      <div className="form-field">
        <label htmlFor="date-range-start">Start date</label>
        <input
          id="date-range-start"
          type="date"
          value={startDate || ''}
          onChange={(e) => onChange({ startDate: e.target.value, endDate })}
        />
      </div>
      <div className="form-field">
        <label htmlFor="date-range-end">End date</label>
        <input
          id="date-range-end"
          type="date"
          value={endDate || ''}
          onChange={(e) => onChange({ startDate, endDate: e.target.value })}
        />
      </div>
      <button type="button" className="btn btn--secondary" onClick={handleApply}>
        Apply Date Range
      </button>
      {error && (
        <span className="form-field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
