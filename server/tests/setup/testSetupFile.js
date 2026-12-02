import { readFile } from 'node:fs/promises';
import { beforeAll, afterEach } from 'vitest';
// Must be imported before any module that imports 'cloudinary' — with
// isolate:false the whole suite shares one module registry, so this single
// mock (registered once here) applies for every test file in the run and
// the real Cloudinary SDK is never loaded during tests.
import '../mocks/cloudinaryMock.js';
import { resetCloudinaryMock } from '../mocks/cloudinaryMock.js';
import '../mocks/nominatimMock.js';
import { resetNominatimMock } from '../mocks/nominatimMock.js';
import '../mocks/emailMock.js';
import { resetEmailMock } from '../mocks/emailMock.js';
import { resetGeocodingCache } from '../../src/modules/geocoding/geocoding.service.js';
import { URI_FILE_PATH } from './globalSetup.js';
import './testApp.js';
import { connectTestDatabase, clearTestDatabase } from './testDatabase.js';

// With isolate: false and a single fork, every test file shares one Node
// module registry and therefore one live mongoose connection/model set.
// Connecting is idempotent (see connectTestDatabase), so each file's
// beforeAll is a safe no-op after the first. Disconnecting must NOT happen
// between files — only once, for the whole run, in globalSetup's teardown —
// otherwise later files would run their queries against a dead connection
// while sharing the same in-process mongoose singleton as earlier files.
beforeAll(async () => {
  const uri = (await readFile(URI_FILE_PATH, 'utf-8')).trim();
  process.env.MONGODB_URI = uri;
  await connectTestDatabase(uri);
});

afterEach(async () => {
  await clearTestDatabase();
  resetCloudinaryMock();
  resetNominatimMock();
  resetGeocodingCache();
  resetEmailMock();
});
