import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { Clinic } = await import('../server/src/modules/clinics/clinic.model.js');
const { ROLES } = await import('../server/src/shared/constants/roles.js');
const { CLINIC_VERIFICATION_STATUS } = await import(
  '../server/src/shared/constants/clinicStatuses.js'
);

const loadJson = async (relativePath) => {
  const fullPath = path.join(__dirname, relativePath);
  const contents = await readFile(fullPath, 'utf-8');
  return JSON.parse(contents);
};

const run = async () => {
  await connectDatabase();

  const systemAdmin = await User.findOne({ role: ROLES.ADMIN }).sort({ createdAt: 1 });

  if (!systemAdmin) {
    throw new Error(
      'No administrator account found. Run "npm run create-admin" before seeding demo clinics.'
    );
  }

  const clinics = await loadJson('../database/seed/clinics/default-demo-clinics.json');

  let created = 0;
  let skipped = 0;

  for (const clinic of clinics) {
    const existing = await Clinic.findOne({ registrationNumber: clinic.registrationNumber });

    if (existing) {
      skipped += 1;
      continue;
    }

    await Clinic.create({
      ...clinic,
      createdBy: systemAdmin._id,
      verificationStatus: CLINIC_VERIFICATION_STATUS.APPROVED,
      submittedAt: new Date(),
      reviewedAt: new Date(),
      reviewedBy: systemAdmin._id,
      isActive: true,
    });
    created += 1;
  }

  console.log(`Demo clinics: ${created} created, ${skipped} already existed (skipped).`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to seed demo clinics:', error.message);
  const { default: mongoose } = await import('mongoose');
  await mongoose.disconnect();
  process.exit(1);
});
