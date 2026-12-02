import { vi } from 'vitest';

// A stateful in-memory fake of the email transport module
// (src/modules/email/email.transport.js). Tests never open a real SMTP
// connection — every call either resolves with a fixture message ID or
// rejects with a simulated error, mirroring the nominatimMock.js pattern.
export const emailMockState = {
  sentMessages: [],
  nextError: null,
  // When set, every call fails with this error instead of just the next
  // one — used to test the "gives up after maxRetries" boundary, where
  // nextError alone (consumed on the first failing attempt) can't
  // distinguish "failed once then succeeded" from "failed on every retry".
  alwaysFailWith: null,
  callCount: 0,
};

export const resetEmailMock = () => {
  emailMockState.sentMessages = [];
  emailMockState.nextError = null;
  emailMockState.alwaysFailWith = null;
  emailMockState.callCount = 0;
};

vi.mock('../../src/modules/email/email.transport.js', () => ({
  sendMail: vi.fn(async (message) => {
    emailMockState.callCount += 1;

    if (emailMockState.alwaysFailWith) {
      throw emailMockState.alwaysFailWith;
    }

    if (emailMockState.nextError) {
      const error = emailMockState.nextError;
      emailMockState.nextError = null;
      throw error;
    }

    emailMockState.sentMessages.push(message);
    return { messageId: `mock-message-id-${emailMockState.callCount}` };
  }),
}));
