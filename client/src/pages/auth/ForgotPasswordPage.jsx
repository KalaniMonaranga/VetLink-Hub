import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authService } from '../../services/authService';
import { normalizeApiError } from '../../services/apiError';
import { emailSchema } from '../../utils/validators';

const GENERIC_SUCCESS_MESSAGE =
  'If an account exists for that email address, a password reset link has been sent.';

const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export function ForgotPasswordPage() {
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    setSubmitError(null);
    try {
      await authService.requestPasswordReset(email);
      setIsSubmitted(true);
    } catch (err) {
      // Even on a server/network error we do not reveal whether the email
      // exists — only genuine request failures (network down, 429, 5xx)
      // surface an error; the API itself always returns success for both
      // known and unknown emails.
      const normalized = normalizeApiError(err);
      setSubmitError(normalized);
    }
  };

  if (isSubmitted) {
    return (
      <>
        <h1>Forgot Your Password?</h1>
        <p>{GENERIC_SUCCESS_MESSAGE}</p>
        <div className="auth-page__links">
          <Link to="/login">Back to login</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>Forgot Your Password?</h1>
      <p>Enter your account email address and we&apos;ll send you a link to reset your password.</p>

      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-field">
          <label htmlFor="email">Email Address</label>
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

        {submitError && (
          <div className="form-error" role="alert" aria-live="assertive">
            <p className="form-error__message">{submitError.message}</p>
            {submitError.requestId && (
              <p className="form-error__request-id">Support reference: {submitError.requestId}</p>
            )}
          </div>
        )}

        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>

      <div className="auth-page__links">
        <Link to="/login">Back to login</Link>
      </div>
    </>
  );
}
