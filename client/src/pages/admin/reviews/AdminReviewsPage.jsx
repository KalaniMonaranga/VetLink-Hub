import { useCallback, useEffect, useState } from 'react';
import { adminReviewService } from '../../../services/adminReviewService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { useReviewRealtime } from '../../../hooks/useReviewRealtime';

const STATUS_OPTIONS = [
  { value: 'published', label: 'Published' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'flagged', label: 'Flagged' },
];

const RATING_OPTIONS = [5, 4, 3, 2, 1].map((r) => ({ value: String(r), label: `${r} star${r === 1 ? '' : 's'}` }));

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access review moderation.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load reviews right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function AdminReviewsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [rating, setRating] = useState('');
  const [page, setPage] = useState(1);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    search: search || undefined,
    status: status || undefined,
    rating: rating || undefined,
  });

  const loadReviews = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminReviewService.listReviews(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReviews({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useReviewRealtime(
    useCallback(() => {
      loadReviews(buildParams(page));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, search, status, rating])
  );

  const applyFilters = () => {
    setPage(1);
    loadReviews(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadReviews(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Reviews" description="Review and moderate customer reviews." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="review-search">Search</label>
          <input
            id="review-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Review ID, title, or comment"
          />
        </div>
        <AdminStatusFilter id="review-status" label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
        <AdminStatusFilter id="review-rating" label="Rating" value={rating} onChange={setRating} options={RATING_OPTIONS} />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading reviews..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadReviews(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No reviews found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Customer reviews"
            columns={[
              { key: 'reviewId', label: 'Review ID' },
              { key: 'rating', label: 'Rating', render: (row) => `${row.rating}/5` },
              { key: 'title', label: 'Title', render: (row) => row.title || '—' },
              { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            ]}
            rows={items.map((r) => ({ id: r.reviewId, ...r }))}
            getRowLink={(row) => `/admin/reviews/${row.reviewId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
