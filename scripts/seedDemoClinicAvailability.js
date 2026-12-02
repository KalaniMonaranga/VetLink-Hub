import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { Clinic } = await import('../server/src/modules/clinics/clinic.model.js');
const { AvailabilityRule } = await import(
  '../server/src/modules/clinic-availability/availabilityRule.model.js'
);
const { ROLES } = await import('../server/src/shared/constants/roles.js');

// Demo clinics are open Mon-Sat, 09:00-17:00, in 30 minute slots with a
// 10 minute buffer between appointments, for every service the clinic lists.
const WORKING_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const START_TIME = '09:00';
const END_TIME = '17:00';
const SLOT_DURATION_MINUTES = 30;
const BUFFER_MINUTES = 10;

const run = async () => {
  await connectDatabase();

  const systemAdmin = await User.findOne({ role: ROLES.ADMIN }).sort({ createdAt: 1 });

  if (!systemAdmin) {
    throw new Error(
      'No administrator account found. Run "npm run create-admin" before seeding availability.'
    );
  }

  const clinics = await Clinic.find({ registrationNumber: { $regex: /^DEMO-REG-/ } });

  if (clinics.length === 0) {
    console.log('No demo clinics found. Run "npm run seed-demo-clinics" first.');
    await mongoose.disconnect();
    return;
  }

  let created = 0;
  let skipped = 0;

  for (const clinic of clinics) {
    for (const service of clinic.services) {
      for (const dayOfWeek of WORKING_DAYS) {
        const existing = await AvailabilityRule.findOne({
          clinic: clinic._id,
          veterinarian: null,
          service,
          dayOfWeek,
          isActive: true,
        });

        if (existing) {
          skipped += 1;
          continue;
        }

        await AvailabilityRule.create({
          clinic: clinic._id,
          service,
          dayOfWeek,
          startTime: START_TIME,
          endTime: END_TIME,
          slotDurationMinutes: SLOT_DURATION_MINUTES,
          bufferMinutes: BUFFER_MINUTES,
          createdBy: systemAdmin._id,
          updatedBy: systemAdmin._id,
        });
        created += 1;
      }
    }
  }

  console.log(`Demo clinic availability rules: ${created} created, ${skipped} already existed (skipped).`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to seed demo clinic availability:', error.message);
  const { default: mongoose } = await import('mongoose');
  await mongoose.disconnect();
  process.exit(1);
});
