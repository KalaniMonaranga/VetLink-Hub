import { describe, it, expect, beforeEach } from 'vitest';
import { sendEmail } from '../../src/modules/email/email.service.js';

const baseConfig = {
  enabled: true,
  provider: 'smtp',
  host: 'smtp.example.com',
  port: 587,
  secure: false,
  user: 'smtp-user',
  password: 'smtp-password',
  fromName: 'VetLink-Hub',
  fromAddress: 'no-reply@example.com',
  replyTo: undefined,
  timeoutMs: 10000,
  maxRetries: 2,
};

// sendEmail() takes optional config and sendMailFn parameters (defaulting
// to the real environment-driven emailConfig and the real SMTP transport)
// specifically so this file can exercise enabled/disabled behaviour,
// retries, and failure handling with plain in-file substitutes — no
// vi.mock/module-registry mocking involved. That approach was tried first
// but proved unreliable specifically under `npm run test:coverage`
// (coverage instrumentation changes module-resolution timing enough that
// vi.mock hoisting for a module imported by only this one test file,
// email.transport.js, sometimes failed to apply, letting a real
// ECONNREFUSED attempt through). Direct dependency injection removes that
// failure mode entirely — there is no module seam left to mis-hoist.
const buildConfig = (overrides = {}) => ({ ...baseConfig, ...overrides });

const buildFakeSendMail = () => {
  const state = { sentMessages: [], nextError: null, alwaysFailWith: null, callCount: 0 };

  const sendMailFn = async (message) => {
    state.callCount += 1;

    if (state.alwaysFailWith) {
      throw state.alwaysFailWith;
    }
    if (state.nextError) {
      const error = state.nextError;
      state.nextError = null;
      throw error;
    }

    state.sentMessages.push(message);
    return { messageId: `fake-message-id-${state.callCount}` };
  };

  return { sendMailFn, state };
};

describe('email.service.js — sendEmail', () => {
  let sendMailFn;
  let state;

  beforeEach(() => {
    ({ sendMailFn, state } = buildFakeSendMail());
  });

  it('sends a valid email successfully with html and text', async () => {
    const result = await sendEmail(
      {
        to: 'owner@example.com',
        subject: 'Test Subject',
        text: 'Plain text body',
        html: '<p>HTML body</p>',
        templateName: 'test_email',
      },
      buildConfig(),
      sendMailFn
    );

    expect(result.accepted).toBe(true);
    expect(result.messageId).toBeDefined();
    expect(result.provider).toBe('smtp');
    expect(state.sentMessages).toHaveLength(1);
    expect(state.sentMessages[0]).toMatchObject({
      to: 'owner@example.com',
      subject: 'Test Subject',
      text: 'Plain text body',
      html: '<p>HTML body</p>',
    });
  });

  it('uses the configured default sender, never a caller-supplied one', async () => {
    await sendEmail(
      { to: 'owner@example.com', subject: 'Test', text: 'Body', from: 'attacker@evil.example.com' },
      buildConfig(),
      sendMailFn
    );

    expect(state.sentMessages[0].from).toBe('"VetLink-Hub" <no-reply@example.com>');
  });

  it('applies the optional Reply-To when provided', async () => {
    await sendEmail(
      { to: 'owner@example.com', subject: 'Test', text: 'Body', replyTo: 'support@example.com' },
      buildConfig(),
      sendMailFn
    );

    expect(state.sentMessages[0].replyTo).toBe('support@example.com');
  });

  it('falls back to the configured replyTo when none is supplied', async () => {
    await sendEmail(
      { to: 'owner@example.com', subject: 'Test', text: 'Body' },
      buildConfig({ replyTo: 'default-reply@example.com' }),
      sendMailFn
    );

    expect(state.sentMessages[0].replyTo).toBe('default-reply@example.com');
  });

  it('rejects an invalid recipient address', async () => {
    await expect(
      sendEmail({ to: 'not-an-email', subject: 'Test', text: 'Body' }, buildConfig(), sendMailFn)
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(state.sentMessages).toHaveLength(0);
  });

  it('rejects a missing subject', async () => {
    await expect(
      sendEmail({ to: 'owner@example.com', text: 'Body' }, buildConfig(), sendMailFn)
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects missing content (no text or html)', async () => {
    await expect(
      sendEmail({ to: 'owner@example.com', subject: 'Test' }, buildConfig(), sendMailFn)
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('is skipped safely when email is disabled', async () => {
    const result = await sendEmail(
      { to: 'owner@example.com', subject: 'Test', text: 'Body' },
      buildConfig({ enabled: false }),
      sendMailFn
    );

    expect(result).toEqual({ accepted: false, skipped: true, reason: 'email_disabled' });
    expect(state.sentMessages).toHaveLength(0);
  });

  it('does not throw when disabled even with an invalid recipient (skip happens before validation)', async () => {
    const result = await sendEmail(
      { to: 'not-an-email', subject: '', text: '' },
      buildConfig({ enabled: false }),
      sendMailFn
    );
    expect(result.skipped).toBe(true);
  });

  it('converts an SMTP failure into a safe ApiError without leaking the raw error', async () => {
    const smtpError = new Error('535 Authentication failed for user smtp-user with password hunter2');
    smtpError.code = 'EAUTH';
    state.nextError = smtpError;

    try {
      await sendEmail({ to: 'owner@example.com', subject: 'Test', text: 'Body' }, buildConfig(), sendMailFn);
      expect.fail('Expected sendEmail to throw');
    } catch (error) {
      expect(error.statusCode).toBe(500);
      expect(error.message).not.toContain('hunter2');
      expect(error.message).not.toContain('smtp-user');
    }
  });

  it('retries a temporary connection failure and eventually succeeds', async () => {
    const timeoutError = new Error('Connection timed out');
    timeoutError.code = 'ETIMEDOUT';
    state.nextError = timeoutError;

    const result = await sendEmail(
      { to: 'owner@example.com', subject: 'Test', text: 'Body' },
      buildConfig(),
      sendMailFn
    );

    expect(result.accepted).toBe(true);
    expect(state.callCount).toBe(2);
  });

  it('does not retry a permanent failure such as invalid credentials', async () => {
    const authError = new Error('Invalid login');
    authError.code = 'EAUTH';
    state.nextError = authError;

    await expect(
      sendEmail({ to: 'owner@example.com', subject: 'Test', text: 'Body' }, buildConfig(), sendMailFn)
    ).rejects.toMatchObject({ statusCode: 500 });
    expect(state.callCount).toBe(1);
  });

  it('does not exceed the configured maximum retry count', async () => {
    const timeoutError = new Error('Connection timed out');
    timeoutError.code = 'ETIMEDOUT';
    state.alwaysFailWith = timeoutError;

    await expect(
      sendEmail(
        { to: 'owner@example.com', subject: 'Test', text: 'Body' },
        buildConfig({ maxRetries: 1 }),
        sendMailFn
      )
    ).rejects.toMatchObject({ statusCode: 500 });

    // maxRetries: 1 means 1 initial attempt + 1 retry = 2 total attempts.
    expect(state.callCount).toBe(2);
  });

  it('never connects to a real SMTP server during automated tests', async () => {
    await sendEmail({ to: 'owner@example.com', subject: 'Test', text: 'Body' }, buildConfig(), sendMailFn);

    // sendMailFn here is an in-file fake with no network access at all —
    // there is no code path through which this test could reach a real
    // SMTP server, regardless of module-mocking behaviour.
    expect(state.sentMessages).toHaveLength(1);
  });
});
