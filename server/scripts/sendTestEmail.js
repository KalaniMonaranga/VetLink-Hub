import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const { sendEmail } = await import('../src/modules/email/email.service.js');
const { buildTestEmail } = await import('../src/modules/email/templates/testEmailTemplate.js');
const { isValidEmailAddress } = await import('../src/modules/email/email.validator.js');
const { EMAIL_TEMPLATE_NAMES } = await import('../src/modules/email/email.constants.js');
const { emailConfig } = await import('../src/config/email.js');

const recipient = process.argv[2];

async function run() {
  if (!recipient) {
    console.error('Usage: npm run email:test -- your-test-email@example.com');
    process.exit(1);
  }

  if (!isValidEmailAddress(recipient)) {
    console.error(`"${recipient}" is not a valid email address.`);
    process.exit(1);
  }

  if (!emailConfig.enabled) {
    console.error(
      'EMAIL_ENABLED is not set to true — set EMAIL_ENABLED=true and your SMTP_* variables in server/.env, then try again.'
    );
    process.exit(1);
  }

  console.log(`Sending a test email to ${recipient} via ${emailConfig.host}:${emailConfig.port}...`);

  const { subject, html, text } = buildTestEmail({ recipientEmail: recipient });

  const result = await sendEmail({
    to: recipient,
    subject,
    html,
    text,
    templateName: EMAIL_TEMPLATE_NAMES.TEST_EMAIL,
  });

  if (result.skipped) {
    console.error('Email sending was skipped (email_disabled). This should not happen — check EMAIL_ENABLED.');
    process.exit(1);
  }

  console.log('Test email sent successfully.');
  console.log(`  Provider:  ${result.provider}`);
  console.log(`  Message ID: ${result.messageId}`);
}

run().catch((error) => {
  console.error('Failed to send test email:', error.message);
  process.exit(1);
});
