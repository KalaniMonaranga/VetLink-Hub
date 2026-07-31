export function ErrorMessage({ message, details, requestId, onRetry }) {
  return (
    <div className="form-error" role="alert">
      <p className="form-error__message">{message || 'Something went wrong.'}</p>

      {Array.isArray(details) && details.length > 0 && (
        <ul className="form-error__details">
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}

      {requestId && (
        <p className="form-error__request-id">Support reference: {requestId}</p>
      )}

      {onRetry && (
        <button type="button" className="form-error__retry" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
