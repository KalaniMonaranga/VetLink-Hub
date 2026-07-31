import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PUBLIC_REGISTERABLE_ROLES, ROLE_LABELS, ROLE_HOME_PATH } from '../../config/roles';
import { normalizeApiError } from '../../services/apiError';
import { emailSchema, passwordSchema } from '../../utils/validators';

const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required'),
    lastName: z.string().trim().min(1, 'Last name is required'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    role: z.enum(PUBLIC_REGISTERABLE_ROLES, { message: 'Select a valid role' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const [submitError, setSubmitError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: PUBLIC_REGISTERABLE_ROLES[0],
    },
  });

  const onSubmit = async ({ firstName, lastName, email, password, role }) => {
    setSubmitError(null);
    try {
      const user = await registerUser({ firstName, lastName, email, password, role });
      navigate(ROLE_HOME_PATH[user.role] || '/', { replace: true });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const details = Array.isArray(normalized.details) ? normalized.details : [];
      setSubmitError({
        ...normalized,
        message: details.length > 0 ? details.join(', ') : normalized.message || 'Registration failed.',
      });
    }
  };

  return (
    <>
      <h1>Create your account</h1>
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-field">
          <label htmlFor="firstName">First name</label>
          <input
            id="firstName"
            autoComplete="given-name"
            aria-invalid={Boolean(errors.firstName)}
            {...register('firstName')}
          />
          {errors.firstName && (
            <span className="form-field__error" role="alert">
              {errors.firstName.message}
            </span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="lastName">Last name</label>
          <input
            id="lastName"
            autoComplete="family-name"
            aria-invalid={Boolean(errors.lastName)}
            {...register('lastName')}
          />
          {errors.lastName && (
            <span className="form-field__error" role="alert">
              {errors.lastName.message}
            </span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
          {errors.email && (
            <span className="form-field__error" role="alert">
              {errors.email.message}
            </span>
          )}
        </div>

        <div className="form-field auth-form__password-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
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
            <span className="form-field__error" role="alert">
              {errors.password.message}
            </span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="confirmPassword">Confirm password</label>
          <input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <span className="form-field__error" role="alert">
              {errors.confirmPassword.message}
            </span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="role">I am a...</label>
          <select id="role" {...register('role')}>
            {PUBLIC_REGISTERABLE_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
          {errors.role && (
            <span className="form-field__error" role="alert">
              {errors.role.message}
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
          {isSubmitting ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <div className="auth-page__links">
        <span>
          Already have an account? <Link to="/login">Log in</Link>
        </span>
      </div>
    </>
  );
}
