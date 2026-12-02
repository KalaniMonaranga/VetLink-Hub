import crypto from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { registerOwner, loginUser, requestPasswordReset, resetPassword } from '../helpers/authTestHelper.js';
import { findOneRaw, updateOneRaw } from '../helpers/databaseTestHelper.js';
import { emailMockState } from '../mocks/emailMock.js';

const GENERIC_MESSAGE = /if an account exists for that email address/i;

const extractTokenFromEmail = (message) => {
  const match = message.html.match(/token=([a-f0-9]{64})/);
  return match?.[1];
};

describe('Password reset — forgot-password', () => {
  it('accepts a request for an existing account and returns the generic message', async () => {
    const { payload } = await registerOwner();

    const res = await requestPasswordReset(payload.email);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(GENERIC_MESSAGE);
    expect(res.body.data).toBeNull();
  });

  it('returns the exact same generic response for an unknown email', async () => {
    const known = await registerOwner();
    const knownRes = await requestPasswordReset(known.payload.email);

    const unknownRes = await requestPasswordReset('does-not-exist@vetlinkhub.test');

    expect(unknownRes.status).toBe(knownRes.status);
    expect(unknownRes.body.message).toBe(knownRes.body.message);
    expect(unknownRes.body.data).toBe(knownRes.body.data);
  });

  it('sends the password reset email through the Task 45 email service for a known account', async () => {
    const { payload } = await registerOwner();

    await requestPasswordReset(payload.email);

    expect(emailMockState.sentMessages).toHaveLength(1);
    expect(emailMockState.sentMessages[0].to).toBe(payload.email.toLowerCase());
    expect(emailMockState.sentMessages[0].subject).toMatch(/reset your vetlink-hub password/i);
    expect(emailMockState.sentMessages[0].html).toContain('reset-password?token=');
  });

  it('does not send any email for an unknown address', async () => {
    await requestPasswordReset('does-not-exist@vetlinkhub.test');

    expect(emailMockState.sentMessages).toHaveLength(0);
  });

  it('stores only a SHA-256 hash of the token, never the raw token', async () => {
    const { payload } = await registerOwner();

    await requestPasswordReset(payload.email);

    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);
    expect(rawToken).toBeTypeOf('string');

    const userDoc = await findOneRaw('users', { email: payload.email.toLowerCase() });
    expect(userDoc.passwordResetTokenHash).toBeTypeOf('string');
    expect(userDoc.passwordResetTokenHash).not.toBe(rawToken);
    expect(userDoc.passwordResetTokenHash).toBe(
      crypto.createHash('sha256').update(rawToken).digest('hex')
    );
  });

  it('stores an expiration timestamp for the reset token', async () => {
    const { payload } = await registerOwner();

    const before = Date.now();
    await requestPasswordReset(payload.email);

    const userDoc = await findOneRaw('users', { email: payload.email.toLowerCase() });
    expect(new Date(userDoc.passwordResetExpiresAt).getTime()).toBeGreaterThan(before);
  });

  it('still returns the generic response when the email service fails (SMTP failure)', async () => {
    const { payload } = await registerOwner();
    emailMockState.alwaysFailWith = Object.assign(new Error('Connection refused'), {
      code: 'ECONNREFUSED',
    });

    const res = await requestPasswordReset(payload.email);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(GENERIC_MESSAGE);
  });

  it('never logs the raw reset token', async () => {
    const { payload } = await registerOwner();
    const logSpy = [];
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk, ...args) => {
      logSpy.push(String(chunk));
      return originalWrite(chunk, ...args);
    };

    try {
      await requestPasswordReset(payload.email);
    } finally {
      process.stdout.write = originalWrite;
    }

    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);
    const combined = logSpy.join('\n');
    expect(combined).not.toContain(rawToken);
  });
});

describe('Password reset — reset-password', () => {
  it('resets the password with a valid token and the new password works for login', async () => {
    const { payload } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    const resetRes = await resetPassword({ token: rawToken, newPassword: 'BrandNewPass123' });

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.success).toBe(true);
    expect(resetRes.body.data).toBeNull();

    const loginRes = await loginUser(payload.email, 'BrandNewPass123');
    expect(loginRes.status).toBe(200);
  });

  it('rejects the old password after a successful reset', async () => {
    const { payload } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    await resetPassword({ token: rawToken, newPassword: 'BrandNewPass123' });

    const loginRes = await loginUser(payload.email, payload.password);
    expect(loginRes.status).toBe(401);
  });

  it('rejects an invalid/unknown token', async () => {
    const res = await resetPassword({ token: 'a'.repeat(64), newPassword: 'BrandNewPass123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/invalid or has expired/i);
  });

  it('rejects a malformed token', async () => {
    const res = await resetPassword({ token: 'not-a-valid-token', newPassword: 'BrandNewPass123' });

    expect(res.status).toBe(400);
  });

  it('rejects a missing token', async () => {
    const agent = await (await import('../helpers/requestHelper.js')).getRequestAgent();

    const res = await agent
      .post('/api/v1/auth/reset-password')
      .send({ newPassword: 'BrandNewPass123', confirmPassword: 'BrandNewPass123' });

    expect(res.status).toBe(400);
  });

  it('rejects a reused (already-consumed) token', async () => {
    const { payload } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    const first = await resetPassword({ token: rawToken, newPassword: 'BrandNewPass123' });
    expect(first.status).toBe(200);

    const second = await resetPassword({ token: rawToken, newPassword: 'AnotherPass456' });
    expect(second.status).toBe(400);
    expect(second.body.message).toMatch(/invalid or has expired/i);
  });

  it('rejects an expired token', async () => {
    const { payload } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    await updateOneRaw(
      'users',
      { email: payload.email.toLowerCase() },
      { $set: { passwordResetExpiresAt: new Date(Date.now() - 60 * 1000) } }
    );

    const res = await resetPassword({ token: rawToken, newPassword: 'BrandNewPass123' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/invalid or has expired/i);
  });

  it('rejects mismatched password confirmation', async () => {
    const { payload } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    const res = await resetPassword({
      token: rawToken,
      newPassword: 'BrandNewPass123',
      confirmPassword: 'SomethingElse456',
    });

    expect(res.status).toBe(400);
  });

  it('rejects a weak new password', async () => {
    const { payload } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    const res = await resetPassword({ token: rawToken, newPassword: 'short' });

    expect(res.status).toBe(400);
  });

  it('clears the reset token fields after a successful reset', async () => {
    const { payload } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    await resetPassword({ token: rawToken, newPassword: 'BrandNewPass123' });

    const userDoc = await findOneRaw('users', { email: payload.email.toLowerCase() });
    expect(userDoc.passwordResetTokenHash).toBeUndefined();
    expect(userDoc.passwordResetExpiresAt).toBeUndefined();
  });

  it('invalidates the existing refresh token session after a successful reset', async () => {
    const { payload } = await registerOwner();
    const loginRes = await loginUser(payload.email, payload.password);
    const oldRefreshToken = loginRes.body.data.refreshToken;

    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);
    await resetPassword({ token: rawToken, newPassword: 'BrandNewPass123' });

    const agent = await (await import('../helpers/requestHelper.js')).getRequestAgent();
    const refreshRes = await agent.post('/api/v1/auth/refresh').send({ refreshToken: oldRefreshToken });

    expect(refreshRes.status).toBe(401);
  });

  it('sets passwordChangedAt on successful reset', async () => {
    const { payload } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    const before = Date.now();
    await resetPassword({ token: rawToken, newPassword: 'BrandNewPass123' });

    const userDoc = await findOneRaw('users', { email: payload.email.toLowerCase() });
    expect(new Date(userDoc.passwordChangedAt).getTime()).toBeGreaterThanOrEqual(before);
  });

  it('handles a suspended account the same as any other during reset', async () => {
    const { payload, user } = await registerOwner();
    await requestPasswordReset(payload.email);
    const rawToken = extractTokenFromEmail(emailMockState.sentMessages[0]);

    await updateOneRaw('users', { _id: user._id }, { $set: { accountStatus: 'suspended' } });

    const res = await resetPassword({ token: rawToken, newPassword: 'BrandNewPass123' });

    // The reset token was already issued before suspension, so completing
    // the reset succeeds — account-status gating happens at login/auth
    // time, not at password-reset time.
    expect(res.status).toBe(200);
  });
});
