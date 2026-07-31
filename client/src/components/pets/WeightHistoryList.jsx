const RECORDED_BY_ROLE_LABELS = {
  owner: 'Recorded by owner',
  veterinarian: 'Recorded by veterinarian',
};

function formatDate(value) {
  if (!value) return 'Not provided';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not provided';

  return date.toLocaleDateString();
}

export function WeightHistoryList({ records }) {
  return (
    <ul className="weight-history-list">
      {records.map((record) => (
        <li key={record.weightRecordId || record.recordedAt} className="weight-history-item">
          <article aria-labelledby={`${record.weightRecordId}-weight`}>
            <div className="weight-history-item__header">
              <span id={`${record.weightRecordId}-weight`} className="weight-history-item__weight">
                {record.weightKg} kg
              </span>
              <span
                className={`weight-status ${
                  record.isVerified ? 'weight-status--verified' : 'weight-status--unverified'
                }`}
              >
                {record.isVerified ? 'Verified' : 'Unverified'}
              </span>
            </div>

            <dl className="weight-history-item__meta">
              <div>
                <dt>Recorded date</dt>
                <dd>{formatDate(record.recordedAt)}</dd>
              </div>
              <div>
                <dt>Recorded by</dt>
                <dd>{RECORDED_BY_ROLE_LABELS[record.recordedByRole] || 'Not provided'}</dd>
              </div>
              {record.weightRecordId && (
                <div>
                  <dt>Record ID</dt>
                  <dd className="weight-history-item__id">{record.weightRecordId}</dd>
                </div>
              )}
            </dl>

            {record.notes && <p className="weight-history-item__notes">{record.notes}</p>}
          </article>
        </li>
      ))}
    </ul>
  );
}
