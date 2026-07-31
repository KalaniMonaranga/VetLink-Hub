import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let replSet;

const PRODUCTION_LIKE_PATTERN = /mongodb\.net|mongodb\+srv/i;

const assertTestEnv = (fnName) => {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error(`${fnName}() may only be called when NODE_ENV=test`);
  }
};

/**
 * Starts the shared in-memory MongoDB replica set (once per test run) and
 * returns its connection URI. Does not connect mongoose — each worker
 * process/test file connects independently via connectTestDatabase().
 */
export const startTestDatabase = async () => {
  assertTestEnv('startTestDatabase');

  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });

  const uri = replSet.getUri();

  if (PRODUCTION_LIKE_PATTERN.test(uri)) {
    throw new Error('Refusing to run tests against a production-like MongoDB URI');
  }

  return uri;
};

export const stopTestDatabase = async () => {
  if (replSet) {
    await replSet.stop();
    replSet = undefined;
  }
};

/**
 * Connects mongoose in the current process to the given in-memory replica
 * set URI. Call once per test file (worker), typically in beforeAll().
 */
export const connectTestDatabase = async (uri) => {
  assertTestEnv('connectTestDatabase');

  if (PRODUCTION_LIKE_PATTERN.test(uri)) {
    throw new Error('Refusing to connect tests to a production-like MongoDB URI');
  }

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri, { dbName: 'vetlink_hub_test' });
  }
};

export const disconnectTestDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export const clearTestDatabase = async () => {
  assertTestEnv('clearTestDatabase');

  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
};
