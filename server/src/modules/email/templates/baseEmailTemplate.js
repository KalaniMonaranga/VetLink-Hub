import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderFooter } from './emailTemplateHelpers.js';

/**
 * Shared HTML shell every email template renders into. title/bodyHtml are
 * expected to already be safe HTML (built by the caller using escapeHtml
 * on any dynamic values) — this shell only escapes the title, since it is
 * rendered as both an HTML heading and inserted more than once.
 */
export const renderBaseEmailTemplate = ({ title, bodyHtml }) => {
  const safeTitle = escapeHtml(title);

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f3ec; font-family: Arial, Helvetica, sans-serif; color: #1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f3ec; padding: 24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width: 560px; background-color: #ffffff; border-radius: 12px; padding: 32px;">
            <tr>
              <td>
                <p style="margin: 0 0 16px; font-size: 14px; font-weight: 700; letter-spacing: 0.04em; color: #7c3aed; text-transform: uppercase;">
                  VetLink-Hub
                </p>
                <h1 style="margin: 0 0 16px; font-size: 20px; color: #111827;">${safeTitle}</h1>
                ${bodyHtml}
                ${renderFooter()}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};
