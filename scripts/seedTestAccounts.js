import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { Veterinarian } = await import('../server/src/modules/veterinarians/veterinarian.model.js');
const { Provider } = await import('../server/src/modules/providers/provider.model.js');
const { ROLES } = await import('../server/src/shared/constants/roles.js');
const { ACCOUNT_STATUS } = await import('../server/src/shared/constants/statuses.js');
const { VERIFICATION_STATUS } = await import('../server/src/shared/constants/verificationStatuses.js');

const PASSWORD = 'TestPass1234';

const upsertUser = async (fields) => {
  const email = fields.email.toLowerCase().trim();
  let user = await User.findOne({ email });
  if (user) {
    console.log(`Already exists: ${email} (${fields.role})`);
    return user;
  }
  user = await User.create({ ...fields, email, password: PASSWORD });
  console.log(`Created: ${email} (${fields.role})`);
  return user;
};

const run = async () => {
  await connectDatabase();

  // 1. Owner - active
  await upsertUser({
    firstName: 'Test',
    lastName: 'Owner',
    email: 'test.owner@vetlinkhub.test',
    role: ROLES.OWNER,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  // 2. Approved veterinarian
  const approvedVet = await upsertUser({
    firstName: 'Approved',
    lastName: 'Vet',
    email: 'test.vet.approved@vetlinkhub.test',
    role: ROLES.VETERINARIAN,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });
  const existingApprovedVetProfile = await Veterinarian.findOne({ user: approvedVet._id });
  if (!existingApprovedVetProfile) {
    await Veterinarian.create({
      user: approvedVet._id,
      doctorRegistrationNumber: 'DRN-900001',
      nic: '199000009001',
      verificationStatus: VERIFICATION_STATUS.APPROVED,
      submittedAt: new Date(),
      reviewedAt: new Date(),
    });
    console.log('  -> veterinarian profile created (approved)');
  }

  // 3. Approved service provider
  const approvedProvider = await upsertUser({
    firstName: 'Approved',
    lastName: 'Provider',
    email: 'test.provider.approved@vetlinkhub.test',
    role: ROLES.SERVICE_PROVIDER,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });
  const existingApprovedProviderProfile = await Provider.findOne({ user: approvedProvider._id });
  if (!existingApprovedProviderProfile) {
    await Provider.create({
      user: approvedProvider._id,
      businessName: 'Test Grooming Co',
      providerType: 'grooming',
      phone: '0770000001',
      verificationStatus: VERIFICATION_STATUS.APPROVED,
      submittedAt: new Date(),
      reviewedAt: new Date(),
    });
    console.log('  -> provider profile created (approved)');
  }

  // 4. Admin
  await upsertUser({
    firstName: 'Test',
    lastName: 'Admin',
    email: 'test.admin@vetlinkhub.test',
    role: ROLES.ADMIN,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  // 5. Pending veterinarian (registered, not yet submitted for verification)
  const pendingVet = await upsertUser({
    firstName: 'Pending',
    lastName: 'Vet',
    email: 'test.vet.pending@vetlinkhub.test',
    role: ROLES.VETERINARIAN,
    accountStatus: ACCOUNT_STATUS.PENDING,
  });
  const existingPendingVetProfile = await Veterinarian.findOne({ user: pendingVet._id });
  if (!existingPendingVetProfile) {
    await Veterinarian.create({
      user: pendingVet._id,
      verificationStatus: VERIFICATION_STATUS.PENDING,
    });
    console.log('  -> veterinarian profile created (pending)');
  }

  // 6. Pending service provider
  const pendingProvider = await upsertUser({
    firstName: 'Pending',
    lastName: 'Provider',
    email: 'test.provider.pending@vetlinkhub.test',
    role: ROLES.SERVICE_PROVIDER,
    accountStatus: ACCOUNT_STATUS.PENDING,
  });
  const existingPendingProviderProfile = await Provider.findOne({ user: pendingProvider._id });
  if (!existingPendingProviderProfile) {
    await Provider.create({
      user: pendingProvider._id,
      businessName: 'Pending Test Business',
      providerType: 'grooming',
      verificationStatus: VERIFICATION_STATUS.PENDING,
    });
    console.log('  -> provider profile created (pending)');
  }

  // 7. Suspended owner account
  await upsertUser({
    firstName: 'Suspended',
    lastName: 'User',
    email: 'test.suspended@vetlinkhub.test',
    role: ROLES.OWNER,
    accountStatus: ACCOUNT_STATUS.SUSPENDED,
  });

  console.log('\nAll test accounts use the password: ' + PASSWORD);
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to seed test accounts:', error.message);
  try {
    const { default: mongooseInstance } = await import('mongoose');
    await mongooseInstance.disconnect();
  } catch {
    // ignore disconnect errors during fatal-error cleanup
  }
  process.exit(1);
});
