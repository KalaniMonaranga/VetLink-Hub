import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { generateReport } = await import('../server/src/modules/system-reports/systemReport.service.js');
const { ROLES } = await import('../server/src/shared/constants/roles.js');

const run = async () => {
  await connectDatabase();

  const systemAdmin = await User.findOne({ role: ROLES.ADMIN }).sort({ createdAt: 1 });

  if (!systemAdmin) {
    throw new Error('No administrator account found. Run "npm run create-admin" first.');
  }

  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
  const endOfYesterday = new Date(startOfToday.getTime() - 1);

  const adminActor = {
    id: systemAdmin._id,
    userId: systemAdmin.userId,
    firstName: systemAdmin.firstName,
    lastName: systemAdmin.lastName,
    email: systemAdmin.email,
  };

  const report = await generateReport(
    adminActor,
    { requestId: 'daily-system-report-script', method: 'SCRIPT', route: 'scripts/generateDailySystemReport.js' },
    {
      reportType: 'system_overview',
      format: 'json',
      startDate: startOfYesterday.toISOString(),
      endDate: endOfYesterday.toISOString(),
      interval: 'day',
    }
  );

  console.log(`Daily system report generated: ${report.reportId} (status: ${report.status}, rows: ${report.rowCount})`);

  await mongoose.disconnect();
};

run()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error('Failed to generate daily system report:', error.message);
    try {
      const { default: mongoose } = await import('mongoose');
      await mongoose.disconnect();
    } catch {
      // ignore disconnect errors during failure handling
    }
    process.exit(1);
  });
