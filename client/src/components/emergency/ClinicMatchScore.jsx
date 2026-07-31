export function ClinicMatchScore({ totalScore, reasons }) {
  return (
    <div className="clinic-match-score">
      {typeof totalScore === 'number' && (
        <span className="clinic-match-score__value">Match score: {totalScore}</span>
      )}
      {Array.isArray(reasons) && reasons.length > 0 && (
        <ul className="clinic-match-score__reasons">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
