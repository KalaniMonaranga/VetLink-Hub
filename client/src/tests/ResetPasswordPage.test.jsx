import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { authService } from '../services/authService';

vi.mock('../services/authService', () => ({
  authService: {
    resetPassword: vi.fn(),
  },
}));

const VALID_TOKEN = 'a'.repeat(64);

function renderPage(path = `/reset-password?token=${VALID_TOKEN}`) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the reset password form when a token is present', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /create a new password/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^new password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm new password/i)).toBeInTheDocument();
  });

  it('reads the token from the URL query string', async () => {
    authService.resetPassword.mockResolvedValue({ success: true, message: 'ok', data: null });
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/^new password$/i), 'BrandNewPass123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'BrandNewPass123');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    expect(authService.resetPassword).toHaveBeenCalledWith({
      token: VALID_TOKEN,
      newPassword: 'BrandNewPass123',
      confirmPassword: 'BrandNewPass123',
    });
  });

  it('shows a missing-token state when no token is in the URL', () => {
    renderPage('/reset-password');

    expect(screen.getByText(/missing its token/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /request a new reset link/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^new password$/i)).not.toBeInTheDocument();
  });

  it('validates password confirmation match', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/^new password$/i), 'BrandNewPass123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'DifferentPass456');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it('validates password strength', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/^new password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm new password/i), 'short');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it('shows a success state and a link to login after a successful reset', async () => {
    authService.resetPassword.mockResolvedValue({
      success: true,
      message: 'Your password has been reset successfully. Please sign in again.',
      data: null,
    });
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/^new password$/i), 'BrandNewPass123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'BrandNewPass123');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText(/password reset successful/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go to login/i })).toHaveAttribute('href', '/login');
  });

  it('shows an error for an invalid token response', async () => {
    authService.resetPassword.mockRejectedValue({
      response: { status: 400, data: { message: 'The password reset link is invalid or has expired.' } },
    });
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/^new password$/i), 'BrandNewPass123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'BrandNewPass123');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText(/invalid or has expired/i)).toBeInTheDocument();
  });

  it('shows an error for an expired token response', async () => {
    authService.resetPassword.mockRejectedValue({
      response: { status: 400, data: { message: 'The password reset link is invalid or has expired.' } },
    });
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/^new password$/i), 'BrandNewPass123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'BrandNewPass123');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText(/invalid or has expired/i)).toBeInTheDocument();
  });

  it('shows a loading state while submitting', async () => {
    let resolvePromise;
    authService.resetPassword.mockReturnValue(
      new Promise((resolve) => {
        resolvePromise = resolve;
      })
    );
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/^new password$/i), 'BrandNewPass123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'BrandNewPass123');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByRole('button', { name: /resetting/i })).toBeDisabled();
    resolvePromise({ success: true, message: 'ok', data: null });
  });

  it('shows a generic server-error state on unexpected failures', async () => {
    authService.resetPassword.mockRejectedValue({
      response: { status: 500, data: {} },
    });
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/^new password$/i), 'BrandNewPass123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'BrandNewPass123');
    await user.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('has a link back to the login page', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /back to login/i })).toHaveAttribute('href', '/login');
  });
});
