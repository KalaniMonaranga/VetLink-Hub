import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';

const CURRENT_YEAR = () => new Date().getFullYear();

/**
 * Renders an optional call-to-action button. url/label are expected to be
 * trusted (server-constructed) values, not raw user input, but are still
 * escaped defensively since they end up inside HTML attributes/text.
 */
export const renderActionButton = (label, url) => {
  if (!label || !url) return '';
  const safeLabel = escapeHtml(label);
  const safeUrl = escapeHtml(url);
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 24px 0;">
      <tr>
        <td style="border-radius: 6px; background-color: #7c3aed;">
          <a href="${safeUrl}" style="display: inline-block; padding: 12px 24px; color: #ffffff; text-decoration: none; font-weight: 600;">
            ${safeLabel}
          </a>
        </td>
      </tr>
    </table>
  `;
};

export const renderFooter = () => `
  <p style="margin: 24px 0 0; font-size: 12px; color: #6b7280;">
    &copy; ${CURRENT_YEAR()} VetLink-Hub. This is an automated message — please do not reply directly to this email unless a reply address was provided.
  </p>
`;

export const renderPlainTextFooter = () => `\n\n© ${CURRENT_YEAR()} VetLink-Hub. This is an automated message.`;
