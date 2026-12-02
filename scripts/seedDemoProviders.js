import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');
const { User } = await import('../server/src/modules/users/user.model.js');
const { Provider } = await import('../server/src/modules/providers/provider.model.js');
const { ServiceListing } = await import('../server/src/modules/service-listings/serviceListing.model.js');
const { ProviderAvailability } = await import(
  '../server/src/modules/provider-availability/providerAvailability.model.js'
);
const { ROLES } = await import('../server/src/shared/constants/roles.js');
const { VERIFICATION_STATUS } = await import('../server/src/shared/constants/verificationStatuses.js');
const { SERVICE_LISTING_STATUS } = await import('../server/src/shared/constants/serviceBookingStatuses.js');
const { DAY_OF_WEEK_VALUES } = await import('../server/src/shared/constants/clinicStatuses.js');

const DEMO_PASSWORD = 'TestPass1234';

const loadJson = async (relativePath) => {
  const fullPath = path.join(__dirname, relativePath);
  const contents = await readFile(fullPath, 'utf-8');
  return JSON.parse(contents);
};

const alwaysOpenWeeklyHours = () =>
  DAY_OF_WEEK_VALUES.map((dayOfWeek) => ({
    dayOfWeek,
    isEnabled: true,
    startTime: '00:00',
    endTime: '23:59',
  }));

const run = async () => {
  await connectDatabase();

  const providers = await loadJson('../database/seed/providers/default-demo-providers.json');

  let created = 0;
  let skipped = 0;

  for (const entry of providers) {
    const email = entry.email.toLowerCase().trim();
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      const existingProfile = await Provider.findOne({ user: existingUser._id });
      if (existingProfile) {
        skipped += 1;
        continue;
      }
    }

    const user =
      existingUser ||
      (await User.create({
        firstName: 'Demo',
        lastName: entry.businessName,
        email,
        password: DEMO_PASSWORD,
        role: ROLES.SERVICE_PROVIDER,
      }));

    const provider = await Provider.create({
      user: user._id,
      businessName: entry.businessName,
      providerType: entry.providerType,
      phone: entry.phone,
      description: entry.description,
      address: entry.address,
      location: entry.location,
      verificationStatus: VERIFICATION_STATUS.APPROVED,
      submittedAt: new Date(),
      reviewedAt: new Date(),
    });

    await ServiceListing.create({
      provider: user._id,
      providerProfile: provider._id,
      title: entry.listing.title,
      category: entry.listing.category,
      description: entry.listing.description,
      supportedSpecies: entry.listing.supportedSpecies,
      price: entry.listing.price,
      serviceLocation: entry.listing.serviceLocation,
      address: entry.address,
      location: entry.location,
      status: SERVICE_LISTING_STATUS.PUBLISHED,
      publishedAt: new Date(),
      isActive: true,
    });

    await ProviderAvailability.create({
      provider: provider._id,
      weeklyHours: alwaysOpenWeeklyHours(),
    });

    created += 1;
  }

  console.log(`Demo providers: ${created} created, ${skipped} already existed (skipped).`);
  console.log(`All demo provider accounts use the password: ${DEMO_PASSWORD}`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to seed demo providers:', error.message);
  const { default: mongooseInstance } = await import('mongoose');
  await mongooseInstance.disconnect();
  process.exit(1);
});
