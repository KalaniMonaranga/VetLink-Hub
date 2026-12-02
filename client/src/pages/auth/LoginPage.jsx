import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME_PATH } from '../../config/roles';
import { normalizeApiError } from '../../services/apiError';
import { friendlyMessageForStatus } from '../../utils/errorHandler';
import { emailSchema } from '../../utils/validators';
import { StatusBadge } from '../../components/common/StatusBadge';

const BLOCKED_STATUS_MESSAGES = {
  suspended: 'Your account is currently suspended.',
  rejected: 'Your verification was rejected. Review your submitted information or contact support.',
  deactivated: 'Your account has been deactivated.',
};

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export function LoginPage() {
  const { login, blockedStatus, logout, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [submitError, setSubmitError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const onSubmit = async ({ email, password }) => {
    setSubmitError(null);
    try {
      const user = await login({ email, password });
      const redirectTo = location.state?.from?.pathname || ROLE_HOME_PATH[user.role] || '/';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const normalized = normalizeApiError(err);
      // A 401 here always means the submitted credentials were rejected —
      // it can never mean a stale session, since no session exists yet at
      // the login screen. friendlyMessageForStatus's generic 401 copy
      // ("session expired") is written for already-authenticated requests,
      // so it must not be used for this specific failure.
      const message =
        normalized.status === 401
          ? 'Invalid email or password.'
          : friendlyMessageForStatus(normalized.status, 'Invalid email or password.');
      setSubmitError({ ...normalized, message });
    }
  };

  if (blockedStatus) {
    return (
      <>
        <h1>Account unavailable</h1>
        <div className="auth-form">
          <StatusBadge status={blockedStatus} />
          <p>{BLOCKED_STATUS_MESSAGES[blockedStatus] || 'Your account cannot access VetLink-Hub right now.'}</p>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              clearAuthError();
              logout();
            }}
          >
            Back to login
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>Sign in</h1>
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
          />
          {errors.email && (
            <span id="email-error" className="form-field__error" role="alert">
              {errors.email.message}
            </span>
          )}
        </div>

        <div className="form-field auth-form__password-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
          <button
            type="button"
            className="auth-form__password-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
          {errors.password && (
            <span id="password-error" className="form-field__error" role="alert">
              {errors.password.message}
            </span>
          )}
        </div>

        <div className="auth-form__remember-row">
          <input id="rememberMe" type="checkbox" {...register('rememberMe')} />
          <label htmlFor="rememberMe">Remember me</label>
        </div>

        {submitError && (
          <div className="form-error" role="alert" aria-live="assertive">
            <p className="form-error__message">{submitError.message}</p>
            {submitError.requestId && (
              <p className="form-error__request-id">Support reference: {submitError.requestId}</p>
            )}
          </div>
        )}

        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <div className="auth-page__links">
        <Link to="/forgot-password">Forgot your password?</Link>
        <span>
          No account? <Link to="/register">Register here</Link>
        </span>
      </div>
    </>
  );
}
