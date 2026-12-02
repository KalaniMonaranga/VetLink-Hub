import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { authService } from '../services/authService';

vi.mock('../services/authService', () => ({
  authService: {
    requestPasswordReset: vi.fn(),
  },
}));

const GENERIC_MESSAGE = /if an account exists for that email address/i;

function renderPage() {
  return render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>
  );
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the forgot password form', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /forgot your password/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send reset link/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to login/i })).toBeInTheDocument();
  });

  it('validates that an email is required', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
    expect(authService.requestPasswordReset).not.toHaveBeenCalled();
  });

  it('validates email format', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/email address/i), 'not-an-email');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(authService.requestPasswordReset).not.toHaveBeenCalled();
  });

  it('shows the generic success message for a known email', async () => {
    authService.requestPasswordReset.mockResolvedValue({
      success: true,
      message: 'If an account exists for that email address, a password reset link has been sent.',
      data: null,
    });

    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/email address/i), 'owner@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByText(GENERIC_MESSAGE)).toBeInTheDocument();
    expect(authService.requestPasswordReset).toHaveBeenCalledWith('owner@example.com');
  });

  it('shows the exact same generic message for an unknown email', async () => {
    authService.requestPasswordReset.mockResolvedValue({
      success: true,
      message: 'If an account exists for that email address, a password reset link has been sent.',
      data: null,
    });

    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/email address/i), 'unknown@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByText(GENERIC_MESSAGE)).toBeInTheDocument();
  });

  it('shows a loading state while submitting', async () => {
    let resolvePromise;
    authService.requestPasswordReset.mockReturnValue(
      new Promise((resolve) => {
        resolvePromise = resolve;
      })
    );

    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/email address/i), 'owner@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByRole('button', { name: /sending/i })).toBeDisabled();
    resolvePromise({ success: true, message: 'ok', data: null });
  });

  it('shows a server error message when the request fails', async () => {
    authService.requestPasswordReset.mockRejectedValue({
      response: { status: 500, data: { message: 'Something went wrong on our end.' } },
    });

    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/email address/i), 'owner@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByText(/something went wrong on our end/i)).toBeInTheDocument();
  });

  it('shows a rate-limit error distinctly from the generic success state', async () => {
    authService.requestPasswordReset.mockRejectedValue({
      response: { status: 429, data: { message: 'Too many password reset requests. Please try again later.' } },
    });

    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/email address/i), 'owner@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => expect(screen.getByText(/too many password reset requests/i)).toBeInTheDocument());
    expect(screen.queryByText(GENERIC_MESSAGE)).not.toBeInTheDocument();
  });

  it('has a link back to the login page', () => {
    renderPage();
    const link = screen.getByRole('link', { name: /back to login/i });
    expect(link).toHaveAttribute('href', '/login');
  });
});
