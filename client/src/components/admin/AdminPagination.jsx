export function AdminPagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;

  const { page, totalPages, totalItems } = pagination;

  return (
    <nav className="admin-pagination" aria-label="Pagination">
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        Previous
      </button>
      <span className="admin-pagination__status" aria-live="polite">
        Page {page} of {totalPages} ({totalItems} total)
      </span>
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        Next
      </button>
    </nav>
  );
}
