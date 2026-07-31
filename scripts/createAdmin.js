import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { ROLES } = await import('../server/src/shared/constants/roles.js');
const { ACCOUNT_STATUS } = await import('../server/src/shared/constants/statuses.js');

const required = (key) => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

const run = async () => {
  const firstName = required('ADMIN_FIRST_NAME');
  const lastName = required('ADMIN_LAST_NAME');
  const email = required('ADMIN_EMAIL').toLowerCase().trim();
  const password = required('ADMIN_PASSWORD');

  await connectDatabase();

  const existingAdmin = await User.findOne({ email });

  if (existingAdmin) {
    console.log(`Admin account already exists for ${email}. No action taken.`);
    await mongoose.disconnect();
    return;
  }

  await User.create({
    firstName,
    lastName,
    email,
    password,
    role: ROLES.ADMIN,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  console.log(`Admin account created successfully for ${email}.`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to create admin account:', error.message);
  const { default: mongoose } = await import('mongoose');
  await mongoose.disconnect();
  process.exit(1);
});
