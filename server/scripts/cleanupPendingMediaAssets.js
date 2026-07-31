import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../src/config/database.js');
const { MediaAsset } = await import('../src/modules/media-assets/mediaAsset.model.js');
const { deleteCloudinaryAsset } = await import('../src/config/cloudinary.js');
const { MEDIA_ASSET_STATUS } = await import('../src/shared/constants/mediaAssetConstants.js');

/**
 * Retries Cloudinary deletion for MediaAsset records stuck in
 * pending_deletion (a prior delete/replace attempt succeeded on the
 * database side but the Cloudinary-side cleanup failed). Idempotent: an
 * asset already gone from Cloudinary is treated as success (see
 * deleteCloudinaryAsset's 'not found' handling in cloudinary.js).
 *
 * Safety:
 * - Dry-run by default. Pass --confirm to actually delete.
 * - Only ever touches folders under vetlink-hub/<NODE_ENV>/... (built
 *   server-side, never from a CLI argument) — there is no code path here
 *   that accepts a folder/environment name from the command line.
 * - Never touches assets whose status isn't exactly pending_deletion.
 */
const args = process.argv.slice(2);
const isConfirmed = args.includes('--confirm');
const limitArg = args.find((arg) => arg.startsWith('--limit='));
const limit = limitArg ? Number(limitArg.split('=')[1]) : 200;

async function run() {
  await connectDatabase();

  const pending = await MediaAsset.find({ deletionStatus: 'pending_deletion' })
    .limit(Number.isFinite(limit) && limit > 0 ? limit : 200)
    .sort({ updatedAt: 1 });

  console.log(`Found ${pending.length} media asset(s) marked pending_deletion.`);

  if (pending.length === 0) {
    await mongoose.disconnect();
    return;
  }

  if (!isConfirmed) {
    console.log('\nDRY RUN (no changes made). Assets that would be retried:');
    for (const asset of pending) {
      console.log(`  - ${asset.mediaAssetId} (${asset.purpose}, publicId=${asset.cloudinaryPublicId})`);
    }
    console.log('\nRe-run with --confirm to actually delete these from Cloudinary.');
    await mongoose.disconnect();
    return;
  }

  let succeeded = 0;
  let stillFailing = 0;

  for (const asset of pending) {
    const result = await deleteCloudinaryAsset(asset.cloudinaryPublicId, {
      resourceType: asset.resourceType,
      deliveryType: asset.deliveryType,
    });

    if (result.succeeded) {
      asset.deletionStatus = 'deleted';
      asset.status = MEDIA_ASSET_STATUS.DELETED;
      await asset.save();
      succeeded += 1;
      console.log(`Deleted: ${asset.mediaAssetId}`);
    } else {
      stillFailing += 1;
      console.log(`Still failing: ${asset.mediaAssetId}`);
    }
  }

  console.log(`\nDone. ${succeeded} cleaned up, ${stillFailing} still pending.`);
  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error('Cleanup script failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
