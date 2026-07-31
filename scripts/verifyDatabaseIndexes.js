import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../server/.env') });

const { default: mongoose } = await import('mongoose');
const { connectDatabase } = await import('../server/src/config/database.js');

/**
 * Every Mongoose model module under server/src/modules that defines a
 * collection with indexes worth verifying. Listed explicitly (rather than
 * discovered via filesystem globbing) so that this script has no
 * dependency on a bundler/loader being able to glob-import ESM files, and
 * so the list is easy to diff against the "server/src/modules" tree
 * (each module's *.model.js file) when a new model is added.
 */
const MODEL_MODULES = [
  '../server/src/modules/adoption-applications/adoptionApplication.model.js',
  '../server/src/modules/adoption-listings/adoptionListing.model.js',
  '../server/src/modules/appointments/appointment.model.js',
  '../server/src/modules/audit-logs/auditLog.model.js',
  '../server/src/modules/breed-health-rules/breedHealthRule.model.js',
  '../server/src/modules/clinic-availability/availabilityRule.model.js',
  '../server/src/modules/clinic-closures/clinicClosure.model.js',
  '../server/src/modules/clinic-staff/clinicStaff.model.js',
  '../server/src/modules/clinics/clinic.model.js',
  '../server/src/modules/conflict-alerts/conflictAlert.model.js',
  '../server/src/modules/conflict-rules/conflictRule.model.js',
  '../server/src/modules/drug-catalog/drugCatalog.model.js',
  '../server/src/modules/emergency-requests/emergencyRequest.model.js',
  '../server/src/modules/media-assets/mediaAsset.model.js',
  '../server/src/modules/medical-records/medicalRecord.model.js',
  '../server/src/modules/medical-records/medicalRecordAmendment.model.js',
  '../server/src/modules/notifications/notification.model.js',
  '../server/src/modules/owners/owner.model.js',
  '../server/src/modules/pet-access/petAccessGrant.model.js',
  '../server/src/modules/pets/pet.model.js',
  '../server/src/modules/prescriptions/prescription.model.js',
  '../server/src/modules/provider-availability/providerAvailability.model.js',
  '../server/src/modules/providers/provider.model.js',
  '../server/src/modules/reviews/review.model.js',
  '../server/src/modules/service-bookings/serviceBooking.model.js',
  '../server/src/modules/service-listings/serviceListing.model.js',
  '../server/src/modules/system-reports/systemReport.model.js',
  '../server/src/modules/triage-assessments/triageAssessment.model.js',
  '../server/src/modules/triage-rules/triageRule.model.js',
  '../server/src/modules/users/user.model.js',
  '../server/src/modules/vaccination-rules/vaccinationRule.model.js',
  '../server/src/modules/vaccinations/vaccination.model.js',
  '../server/src/modules/veterinarians/veterinarian.model.js',
  '../server/src/modules/weight-records/weightRecord.model.js',
];

/**
 * Loads every model module and returns the exported Mongoose model(s) from
 * each. Each module is expected to export at least one `mongoose.Model`
 * (typically as a single named export, e.g. `export const User = ...`).
 */
const loadModels = async () => {
  const models = [];

  for (const relativePath of MODEL_MODULES) {
    const moduleExports = await import(relativePath);

    for (const [exportName, value] of Object.entries(moduleExports)) {
      const looksLikeModel =
        value && typeof value === 'function' && value.prototype instanceof mongoose.Model;

      if (looksLikeModel) {
        models.push({ name: exportName, model: value, sourcePath: relativePath });
      }
    }
  }

  return models;
};

/**
 * Normalizes a Mongo index-key object into a stable, comparable string,
 * e.g. { clinic: 1, status: 1 } -> "clinic:1|status:1".
 */
const keySignature = (key) =>
  Object.entries(key)
    .map(([field, direction]) => `${field}:${direction}`)
    .join('|');

/**
 * Builds the set of index key-signatures the schema declares, combining
 * explicit schema.index(...) calls with unique:true single-field paths
 * (Mongoose auto-creates a unique index for those but does not include
 * them in schema.indexes()... actually it does — Mongoose merges
 * unique:true paths into schema.indexes() output. We still defensively
 * scan schema paths in case a future Mongoose version changes that, so
 * unique:true fields are never silently skipped).
 */
const getDeclaredIndexes = (model) => {
  const declared = new Map();

  for (const [key, options] of model.schema.indexes()) {
    declared.set(keySignature(key), { key, options: options || {} });
  }

  model.schema.eachPath((pathName, schemaType) => {
    if (schemaType.options?.unique) {
      const key = { [pathName]: 1 };
      const signature = keySignature(key);
      if (!declared.has(signature)) {
        declared.set(signature, {
          key,
          options: { unique: true, sparse: Boolean(schemaType.options.sparse) },
        });
      }
    }
  });

  return declared;
};

const isIdIndex = (key) => Object.keys(key).length === 1 && Object.keys(key)[0] === '_id';

const formatKey = (key) => `{ ${Object.entries(key).map(([f, d]) => `${f}: ${d}`).join(', ')} }`;

/**
 * Per-model verification is performed inline in run() below using only
 * `collection.createIndex()` for missing indexes — never
 * `Model.syncIndexes()` and never any `dropIndex`/`dropIndexes` call.
 * syncIndexes() is intentionally avoided everywhere in this script because
 * it can DROP indexes it doesn't recognize from the schema, which would
 * violate the "never remove anything" safety requirement for this script.
 */
const run = async () => {
  console.log('Connecting to MongoDB...');
  await connectDatabase();
  console.log(`Connected: ${mongoose.connection.name}\n`);

  const models = await loadModels();
  console.log(`Discovered ${models.length} model(s) to verify.\n`);

  const results = [];
  let hadFailure = false;

  for (const { name, model } of models) {
    process.stdout.write(`Checking ${name} (${model.collection.collectionName})... `);

    try {
      const declaredMap = getDeclaredIndexes(model);
      const before = await model.collection.indexes();
      const beforeSignatures = new Set(
        before.filter((idx) => !isIdIndex(idx.key)).map((idx) => keySignature(idx.key))
      );

      const missingSpecs = [];
      for (const [signature, { key, options }] of declaredMap.entries()) {
        if (!beforeSignatures.has(signature)) {
          missingSpecs.push({ key, options, signature });
        }
      }

      const createdKeys = [];
      const createFailed = [];

      if (missingSpecs.length > 0) {
        for (const spec of missingSpecs) {
          try {
            // createIndexes is strictly additive: it only ever creates the
            // index we hand it and never touches/drops any other index on
            // the collection. This is the safe alternative to
            // syncIndexes(), which would drop any index it doesn't
            // recognize from the schema.
            await model.collection.createIndex(spec.key, spec.options);
            createdKeys.push(formatKey(spec.key));
          } catch (createError) {
            createFailed.push(`${formatKey(spec.key)} — ${createError.message}`);
          }
        }
      }

      const after = await model.collection.indexes();
      const afterSignatures = new Set(
        after.filter((idx) => !isIdIndex(idx.key)).map((idx) => keySignature(idx.key))
      );

      const matched = [];
      for (const [signature, { key }] of declaredMap.entries()) {
        if (afterSignatures.has(signature) && !createdKeys.includes(formatKey(key))) {
          matched.push(formatKey(key));
        }
      }

      const extra = after
        .filter((idx) => !isIdIndex(idx.key))
        .filter((idx) => !declaredMap.has(keySignature(idx.key)))
        .map((idx) => `${idx.name} ${formatKey(idx.key)}`);

      results.push({
        name,
        collection: model.collection.collectionName,
        matched,
        created: createdKeys,
        createFailed,
        extra,
        error: null,
      });

      console.log('done');
    } catch (error) {
      hadFailure = true;
      results.push({
        name,
        collection: model.collection.collectionName,
        matched: [],
        created: [],
        createFailed: [],
        extra: [],
        error: error.message,
      });
      console.log('FAILED');
    }
  }

  console.log('\n' + '='.repeat(72));
  console.log('DATABASE INDEX VERIFICATION REPORT');
  console.log('='.repeat(72));

  let totalMatched = 0;
  let totalCreated = 0;
  let totalExtra = 0;
  let totalCreateFailed = 0;

  for (const r of results) {
    console.log(`\n${r.name} (${r.collection})`);

    if (r.error) {
      console.log(`  ERROR: ${r.error}`);
      continue;
    }

    if (r.matched.length > 0) {
      console.log(`  OK (already present): ${r.matched.length}`);
      for (const k of r.matched) console.log(`    - ${k}`);
    }

    if (r.created.length > 0) {
      console.log(`  CREATED (were missing): ${r.created.length}`);
      for (const k of r.created) console.log(`    + ${k}`);
    }

    if (r.createFailed.length > 0) {
      console.log(`  FAILED TO CREATE: ${r.createFailed.length}`);
      for (const k of r.createFailed) console.log(`    ! ${k}`);
    }

    if (r.extra.length > 0) {
      console.log(`  WARNING - present in DB but NOT declared in schema: ${r.extra.length}`);
      for (const k of r.extra) console.log(`    ? ${k}`);
      console.log('    (not dropped automatically — review manually if unexpected)');
    }

    if (r.matched.length === 0 && r.created.length === 0 && r.extra.length === 0 && !r.error) {
      console.log('  (no non-_id indexes declared or present)');
    }

    totalMatched += r.matched.length;
    totalCreated += r.created.length;
    totalExtra += r.extra.length;
    totalCreateFailed += r.createFailed.length;

    if (r.createFailed.length > 0) {
      hadFailure = true;
    }
  }

  console.log('\n' + '='.repeat(72));
  console.log('SUMMARY');
  console.log('='.repeat(72));
  console.log(`Models checked:            ${results.length}`);
  console.log(`Indexes already OK:        ${totalMatched}`);
  console.log(`Indexes created:           ${totalCreated}`);
  console.log(`Indexes failed to create:  ${totalCreateFailed}`);
  console.log(`Unexpected extra indexes:  ${totalExtra} (reported only, never dropped)`);
  console.log(`Models with errors:        ${results.filter((r) => r.error).length}`);
  console.log('='.repeat(72));

  await mongoose.disconnect();

  if (hadFailure) {
    console.error('\nCompleted with errors — see above.');
    process.exit(1);
  }

  console.log('\nAll models verified successfully.');
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Fatal error while verifying database indexes:', error.message);
  try {
    const { default: mongooseInstance } = await import('mongoose');
    await mongooseInstance.disconnect();
  } catch {
    // ignore disconnect errors during fatal-error cleanup
  }
  process.exit(1);
});
