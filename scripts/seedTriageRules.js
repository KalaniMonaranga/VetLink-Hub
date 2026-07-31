import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { TriageRule } = await import('../server/src/modules/triage-rules/triageRule.model.js');
const { ROLES } = await import('../server/src/shared/constants/roles.js');

const loadJson = async (relativePath) => {
  const fullPath = path.join(__dirname, relativePath);
  const contents = await readFile(fullPath, 'utf-8');
  return JSON.parse(contents);
};

const seedTriageRules = async (systemAdminId) => {
  const rules = await loadJson('../database/rules/triage/default-triage-rules.json');
  let created = 0;
  let skipped = 0;

  for (const rule of rules) {
    const existing = await TriageRule.findOne({ title: rule.title });

    if (existing) {
      skipped += 1;
      continue;
    }

    const created_ = await TriageRule.create({
      ...rule,
      version: 1,
      isActive: true,
      createdBy: systemAdminId,
      updatedBy: systemAdminId,
    });

    created_.ruleFamilyId = created_.ruleId;
    await created_.save();

    created += 1;
  }

  console.log(`Triage rules: ${created} created, ${skipped} already existed (skipped).`);
};

const run = async () => {
  await connectDatabase();

  const systemAdmin = await User.findOne({ role: ROLES.ADMIN }).sort({ createdAt: 1 });

  if (!systemAdmin) {
    throw new Error(
      'No administrator account found. Run "npm run create-admin" before seeding triage rules.'
    );
  }

  await seedTriageRules(systemAdmin._id);

  console.log(
    '\nReminder: these are demonstration decision-support rules for prototype purposes only. ' +
      'They must be reviewed by a qualified veterinary professional before any real-world use.'
  );

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to seed triage rules:', error.message);
  const { default: mongoose } = await import('mongoose');
  await mongoose.disconnect();
  process.exit(1);
});
