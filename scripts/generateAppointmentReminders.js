import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { generateAppointmentReminders } = await import(
  '../server/src/modules/appointment-reminders/appointmentReminder.service.js'
);

const run = async () => {
  await connectDatabase();

  const { appointmentsChecked, remindersCreated } = await generateAppointmentReminders();

  console.log(
    `Appointment reminders: ${appointmentsChecked} confirmed future appointments checked, ${remindersCreated} reminder notifications created.`
  );

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to generate appointment reminders:', error.message);
  const { default: mongoose } = await import('mongoose');
  await mongoose.disconnect();
  process.exit(1);
});
