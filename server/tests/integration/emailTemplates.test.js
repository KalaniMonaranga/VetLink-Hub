import { describe, it, expect } from 'vitest';
import { escapeHtml } from '../../src/shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from '../../src/modules/email/templates/baseEmailTemplate.js';
import { buildTestEmail } from '../../src/modules/email/templates/testEmailTemplate.js';
import { renderActionButton } from '../../src/modules/email/templates/emailTemplateHelpers.js';

describe('escapeHtml', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );
  });

  it('escapes ampersands and single quotes', () => {
    expect(escapeHtml(`Tom & Jerry's <b>`)).toBe('Tom &amp; Jerry&#39;s &lt;b&gt;');
  });

  it('returns an empty string for null or undefined', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });

  it('coerces non-string values to strings before escaping', () => {
    expect(escapeHtml(42)).toBe('42');
  });
});

describe('renderBaseEmailTemplate', () => {
  it('produces HTML containing the VetLink-Hub brand, title and body', () => {
    const html = renderBaseEmailTemplate({ title: 'Hello', bodyHtml: '<p>Body content</p>' });
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('VetLink-Hub');
    expect(html).toContain('Hello');
    expect(html).toContain('<p>Body content</p>');
  });

  it('escapes a dynamic title value', () => {
    const html = renderBaseEmailTemplate({ title: '<script>alert(1)</script>', bodyHtml: '<p>x</p>' });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('includes a copyright footer', () => {
    const html = renderBaseEmailTemplate({ title: 'T', bodyHtml: '<p>x</p>' });
    expect(html).toMatch(/&copy;\s*\d{4}\s*VetLink-Hub/);
  });
});

describe('renderActionButton', () => {
  it('renders a safe link with an escaped label and url', () => {
    const html = renderActionButton('View <Details>', 'https://example.com/?a=1&b=2');
    expect(html).toContain('View &lt;Details&gt;');
    expect(html).toContain('https://example.com/?a=1&amp;b=2');
  });

  it('renders nothing when label or url is missing', () => {
    expect(renderActionButton('', 'https://example.com')).toBe('');
    expect(renderActionButton('Label', '')).toBe('');
  });
});

describe('buildTestEmail', () => {
  it('produces both an HTML and a plain-text version', () => {
    const { subject, html, text } = buildTestEmail({ recipientEmail: 'owner@example.com' });
    expect(subject).toBe('VetLink-Hub Email Configuration Test');
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('owner@example.com');
    expect(text).toContain('owner@example.com');
    expect(text).not.toContain('<');
  });

  it('escapes a recipient address containing HTML-significant characters', () => {
    const maliciousRecipient = '"><script>alert(1)</script>@example.com';
    const { html } = buildTestEmail({ recipientEmail: maliciousRecipient });
    expect(html).not.toContain('<script>alert(1)</script>');
  });

  it('does not include any password, token or credential text', () => {
    const { html, text } = buildTestEmail({ recipientEmail: 'owner@example.com' });
    expect(html.toLowerCase()).not.toMatch(/password|token|secret/);
    expect(text.toLowerCase()).not.toMatch(/password|token|secret/);
  });

  it('includes a development-environment note', () => {
    const { text } = buildTestEmail({ recipientEmail: 'owner@example.com' });
    expect(text.toLowerCase()).toContain('development environment');
  });

  it('includes the required copyright footer in both versions', () => {
    const { html, text } = buildTestEmail({ recipientEmail: 'owner@example.com' });
    expect(html).toMatch(/&copy;\s*\d{4}\s*VetLink-Hub/);
    expect(text).toMatch(/©\s*\d{4}\s*VetLink-Hub/);
  });
});
