export function AdminFilterBar({ children, onSubmit }) {
  return (
    <form
      className="admin-filter-bar"
      role="search"
      aria-label="Filters"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      {children}
    </form>
  );
}
