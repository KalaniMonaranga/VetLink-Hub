import { describe, it, expect } from 'vitest';
import { validateEmailInput, isValidEmailAddress } from '../../src/modules/email/email.validator.js';
import { EMAIL_MAX_SUBJECT_LENGTH } from '../../src/modules/email/email.constants.js';

describe('isValidEmailAddress', () => {
  it('accepts a well-formed address', () => {
    expect(isValidEmailAddress('owner@example.com')).toBe(true);
  });

  it('rejects a malformed address', () => {
    expect(isValidEmailAddress('not-an-email')).toBe(false);
    expect(isValidEmailAddress('missing-domain@')).toBe(false);
    expect(isValidEmailAddress('@missing-local.com')).toBe(false);
  });

  it('rejects non-string input', () => {
    expect(isValidEmailAddress(undefined)).toBe(false);
    expect(isValidEmailAddress(null)).toBe(false);
    expect(isValidEmailAddress(42)).toBe(false);
  });
});

describe('validateEmailInput', () => {
  it('passes for valid input', () => {
    expect(() =>
      validateEmailInput({ to: 'owner@example.com', subject: 'Subject', text: 'Body' })
    ).not.toThrow();
  });

  const getDetails = (fn) => {
    try {
      fn();
      throw new Error('Expected validateEmailInput to throw');
    } catch (error) {
      return error.details || [];
    }
  };

  it('rejects an invalid recipient', () => {
    const details = getDetails(() => validateEmailInput({ to: 'bad', subject: 'Subject', text: 'Body' }));
    expect(details.some((d) => /valid recipient/i.test(d))).toBe(true);
  });

  it('rejects a missing subject', () => {
    const details = getDetails(() => validateEmailInput({ to: 'owner@example.com', text: 'Body' }));
    expect(details.some((d) => /subject/i.test(d))).toBe(true);
  });

  it('rejects an overly long subject', () => {
    const longSubject = 'a'.repeat(EMAIL_MAX_SUBJECT_LENGTH + 1);
    const details = getDetails(() =>
      validateEmailInput({ to: 'owner@example.com', subject: longSubject, text: 'Body' })
    );
    expect(details.some((d) => /subject/i.test(d))).toBe(true);
  });

  it('rejects missing content when neither text nor html is provided', () => {
    const details = getDetails(() => validateEmailInput({ to: 'owner@example.com', subject: 'Subject' }));
    expect(details.some((d) => /content/i.test(d))).toBe(true);
  });

  it('accepts html-only content', () => {
    expect(() =>
      validateEmailInput({ to: 'owner@example.com', subject: 'Subject', html: '<p>Body</p>' })
    ).not.toThrow();
  });
});
