import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { DrugCatalog } = await import('../server/src/modules/drug-catalog/drugCatalog.model.js');
const { ConflictRule } = await import('../server/src/modules/conflict-rules/conflictRule.model.js');
const { ROLES } = await import('../server/src/shared/constants/roles.js');

const loadJson = async (relativePath) => {
  const fullPath = path.join(__dirname, relativePath);
  const contents = await readFile(fullPath, 'utf-8');
  return JSON.parse(contents);
};

const seedDrugCatalog = async (systemAdminId) => {
  const drugs = await loadJson('../database/rules/medical-conflicts/default-drug-catalog.json');
  let created = 0;
  let skipped = 0;

  for (const drug of drugs) {
    const existing = await DrugCatalog.findOne({ medicationName: drug.medicationName });

    if (existing) {
      skipped += 1;
      continue;
    }

    await DrugCatalog.create({
      ...drug,
      version: 1,
      isActive: true,
      createdBy: systemAdminId,
      updatedBy: systemAdminId,
    });
    created += 1;
  }

  console.log(`Drug catalog: ${created} created, ${skipped} already existed (skipped).`);
};

const seedConflictRules = async (systemAdminId) => {
  const rules = await loadJson('../database/rules/medical-conflicts/default-conflict-rules.json');
  let created = 0;
  let skipped = 0;

  for (const rule of rules) {
    const existing = await ConflictRule.findOne({
      conflictType: rule.conflictType,
      title: rule.title,
    });

    if (existing) {
      skipped += 1;
      continue;
    }

    await ConflictRule.create({
      ...rule,
      version: 1,
      isActive: true,
      createdBy: systemAdminId,
      updatedBy: systemAdminId,
    });
    created += 1;
  }

  console.log(`Conflict rules: ${created} created, ${skipped} already existed (skipped).`);
};

const run = async () => {
  await connectDatabase();

  const systemAdmin = await User.findOne({ role: ROLES.ADMIN }).sort({ createdAt: 1 });

  if (!systemAdmin) {
    throw new Error(
      'No administrator account found. Run "npm run create-admin" before seeding conflict rules.'
    );
  }

  await seedDrugCatalog(systemAdmin._id);
  await seedConflictRules(systemAdmin._id);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to seed conflict rules:', error.message);
  const { default: mongoose } = await import('mongoose');
  await mongoose.disconnect();
  process.exit(1);
});
