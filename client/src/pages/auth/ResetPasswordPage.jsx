import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { authService } from '../../services/authService';
import { normalizeApiError } from '../../services/apiError';
import { passwordSchema } from '../../utils/validators';

const resetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [submitError, setSubmitError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async ({ newPassword, confirmPassword }) => {
    setSubmitError(null);
    try {
      await authService.resetPassword({ token, newPassword, confirmPassword });
      setIsSubmitted(true);
    } catch (err) {
      const normalized = normalizeApiError(err);
      const details = Array.isArray(normalized.details) ? normalized.details : [];
      setSubmitError({
        ...normalized,
        message:
          details.length > 0
            ? details.join(', ')
            : normalized.message || 'The password reset link is invalid or has expired.',
      });
    }
  };

  if (!token) {
    return (
      <>
        <h1>Reset Password</h1>
        <div className="form-error" role="alert" aria-live="assertive">
          <p className="form-error__message">
            This password reset link is missing its token. Please request a new one.
          </p>
        </div>
        <div className="auth-page__links">
          <Link to="/forgot-password">Request a new reset link</Link>
          <span>
            <Link to="/login">Back to login</Link>
          </span>
        </div>
      </>
    );
  }

  if (isSubmitted) {
    return (
      <>
        <h1>Password Reset Successful</h1>
        <p>Your password has been reset successfully. Please sign in again.</p>
        <div className="auth-page__links">
          <Link to="/login" className="btn btn--primary">
            Go to login
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>Create a New Password</h1>
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-field auth-form__password-field">
          <label htmlFor="newPassword">New Password</label>
          <input
            id="newPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.newPassword)}
            aria-describedby={errors.newPassword ? 'newPassword-error' : undefined}
            {...register('newPassword')}
          />
          <button
            type="button"
            className="auth-form__password-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
          {errors.newPassword && (
            <span id="newPassword-error" className="form-field__error" role="alert">
              {errors.newPassword.message}
            </span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="confirmPassword">Confirm New Password</label>
          <input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <span id="confirmPassword-error" className="form-field__error" role="alert">
              {errors.confirmPassword.message}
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
          {isSubmitting ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>

      <div className="auth-page__links">
        <Link to="/login">Back to login</Link>
      </div>
    </>
  );
}
