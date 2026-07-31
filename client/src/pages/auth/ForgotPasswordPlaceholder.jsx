import { Link } from 'react-router-dom';

export function ForgotPasswordPlaceholder() {
  return (
    <div className="auth-page">
      <div className="auth-page__panel">
        <h1>Forgot Password</h1>
        <p>Password reset is not available yet. Please contact support for help accessing your account.</p>
        <Link to="/login" className="btn btn--primary">
          Back to login
        </Link>
      </div>
    </div>
  );
}
