import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { VaccinationRule } = await import(
  '../server/src/modules/vaccination-rules/vaccinationRule.model.js'
);
const { BreedHealthRule } = await import(
  '../server/src/modules/breed-health-rules/breedHealthRule.model.js'
);
const { ROLES } = await import('../server/src/shared/constants/roles.js');

const loadJson = async (relativePath) => {
  const fullPath = path.join(__dirname, relativePath);
  const contents = await readFile(fullPath, 'utf-8');
  return JSON.parse(contents);
};

const seedVaccinationRules = async (systemAdminId) => {
  const rules = await loadJson('../database/rules/vaccinations/default-vaccination-rules.json');
  let created = 0;
  let skipped = 0;

  for (const rule of rules) {
    const existing = await VaccinationRule.findOne({
      vaccineName: rule.vaccineName,
      species: rule.species,
    });

    if (existing) {
      skipped += 1;
      continue;
    }

    await VaccinationRule.create({
      ...rule,
      version: 1,
      isActive: true,
      createdBy: systemAdminId,
      updatedBy: systemAdminId,
    });
    created += 1;
  }

  console.log(`Vaccination rules: ${created} created, ${skipped} already existed (skipped).`);
};

const seedBreedHealthRules = async (systemAdminId) => {
  const rules = await loadJson('../database/rules/breed-health/default-breed-health-rules.json');
  let created = 0;
  let skipped = 0;

  for (const rule of rules) {
    const existing = await BreedHealthRule.findOne({
      species: rule.species,
      breed: rule.breed,
      title: rule.title,
    });

    if (existing) {
      skipped += 1;
      continue;
    }

    await BreedHealthRule.create({
      ...rule,
      version: 1,
      isActive: true,
      createdBy: systemAdminId,
      updatedBy: systemAdminId,
    });
    created += 1;
  }

  console.log(`Breed-health rules: ${created} created, ${skipped} already existed (skipped).`);
};

const run = async () => {
  await connectDatabase();

  const systemAdmin = await User.findOne({ role: ROLES.ADMIN }).sort({ createdAt: 1 });

  if (!systemAdmin) {
    throw new Error(
      'No administrator account found. Run "npm run create-admin" before seeding health rules.'
    );
  }

  await seedVaccinationRules(systemAdmin._id);
  await seedBreedHealthRules(systemAdmin._id);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to seed health rules:', error.message);
  const { default: mongoose } = await import('mongoose');
  await mongoose.disconnect();
  process.exit(1);
});
