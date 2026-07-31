import { StatusBadge } from '../common/StatusBadge';

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

const STATUS_MESSAGES = {
  pending: {
    submitted: 'Your verification submission is being reviewed. Clinical actions that require approval remain unavailable.',
    notSubmitted:
      'Your profile has not yet been submitted for verification. Complete your profile and submit it for review to access clinical actions.',
  },
  approved: 'Your veterinarian account is approved for clinical access.',
  rejected: 'Your verification was not approved. Review the information below before submitting updated details.',
  suspended: 'Your veterinarian account is currently suspended. Protected clinical actions are unavailable.',
};

export function VerificationStatusPanel({ veterinarian }) {
  const status = veterinarian?.verificationStatus || 'pending';
  const submittedAt = formatDate(veterinarian?.submittedAt);
  const reviewedAt = formatDate(veterinarian?.reviewedAt);

  let message;
  if (status === 'pending') {
    message = veterinarian?.submittedAt ? STATUS_MESSAGES.pending.submitted : STATUS_MESSAGES.pending.notSubmitted;
  } else {
    message = STATUS_MESSAGES[status];
  }

  return (
    <section
      className={`verification-panel verification-panel--${status}`}
      aria-labelledby="verification-status-heading"
    >
      <div className="verification-panel__header">
        <h3 id="verification-status-heading">Verification Status</h3>
        <StatusBadge status={status} />
      </div>

      <p>{message}</p>

      <dl className="pet-identity-grid">
        {submittedAt && (
          <div>
            <dt>Submitted</dt>
            <dd>{submittedAt}</dd>
          </div>
        )}
        {reviewedAt && (
          <div>
            <dt>Reviewed</dt>
            <dd>{reviewedAt}</dd>
          </div>
        )}
        <div>
          <dt>Professional registration</dt>
          <dd>{veterinarian?.doctorRegistrationNumber ? 'Provided' : 'Not provided'}</dd>
        </div>
      </dl>

      {status === 'rejected' && veterinarian?.rejectionReason && (
        <p className="verification-panel__reason">
          <strong>Reason:</strong> {veterinarian.rejectionReason}
        </p>
      )}
    </section>
  );
}
