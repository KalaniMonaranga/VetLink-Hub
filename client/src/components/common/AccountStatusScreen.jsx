import { StatusBadge } from './StatusBadge';

const STATUS_MESSAGES = {
  pending: 'Your account is awaiting administrator verification.',
  submitted: 'Your verification information has been submitted for review.',
  rejected: 'Your verification was rejected. Review your submitted information or contact support.',
  suspended: 'Your account is currently suspended.',
  approved: 'Your account is verified.',
};

export function AccountStatusScreen({ status, onLogout }) {
  const message = STATUS_MESSAGES[status] || 'Your account cannot access this area right now.';

  return (
    <div className="account-status-screen">
      <div className="account-status-screen__panel">
        <StatusBadge status={status} />
        <p>{message}</p>
        <button type="button" className="btn btn--secondary" onClick={onLogout}>
          Log out
        </button>
      </div>
    </div>
  );
}
