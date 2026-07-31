import { useEffect, useState } from 'react';
import { adminUserService } from '../../../services/adminUserService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { StatusBadge } from '../../../components/common/StatusBadge';

const ROLE_OPTIONS = [
  { value: 'owner', label: 'Pet Owner' },
  { value: 'veterinarian', label: 'Veterinarian' },
  { value: 'service_provider', label: 'Service Provider' },
  { value: 'admin', label: 'Administrator' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'deactivated', label: 'Deactivated' },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access user management.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load users right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function AdminUsersPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [accountStatus, setAccountStatus] = useState('');
  const [page, setPage] = useState(1);

  const loadUsers = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminUserService.listUsers(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = () => {
    setPage(1);
    loadUsers({ page: 1, limit: 25, search: search || undefined, role: role || undefined, accountStatus: accountStatus || undefined });
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadUsers({ page: nextPage, limit: 25, search: search || undefined, role: role || undefined, accountStatus: accountStatus || undefined });
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Users" description="View and manage platform user accounts." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="user-search">Search</label>
          <input
            id="user-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Business ID, name, or email"
          />
        </div>
        <AdminStatusFilter id="user-role" label="Role" value={role} onChange={setRole} options={ROLE_OPTIONS} />
        <AdminStatusFilter
          id="user-status"
          label="Account status"
          value={accountStatus}
          onChange={setAccountStatus}
          options={STATUS_OPTIONS}
        />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading users..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadUsers({ page, limit: 25 })}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No users found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Platform users"
            columns={[
              { key: 'userId', label: 'User ID' },
              { key: 'name', label: 'Name', render: (row) => `${row.firstName} ${row.lastName}` },
              { key: 'email', label: 'Email' },
              {
                key: 'role',
                label: 'Role',
                render: (row) => ROLE_OPTIONS.find((o) => o.value === row.role)?.label || row.role,
              },
              {
                key: 'accountStatus',
                label: 'Status',
                render: (row) => <StatusBadge status={row.accountStatus} />,
              },
            ]}
            rows={items.map((u) => ({ id: u.userId, ...u }))}
            getRowLink={(row) => `/admin/users/${row.userId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
