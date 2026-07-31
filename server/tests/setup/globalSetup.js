import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const URI_FILE_PATH = path.join(__dirname, '.test-mongo-uri');

export default async function globalSetup() {
  process.env.NODE_ENV = 'test';

  const { startTestDatabase, stopTestDatabase } = await import('./testDatabase.js');

  const uri = await startTestDatabase();

  await mkdir(__dirname, { recursive: true });
  await writeFile(URI_FILE_PATH, uri, 'utf-8');

  // globalSetup keeps the replica set process alive for the whole run; each
  // test file connects mongoose to this same URI independently in its own
  // worker (worker processes do not inherit process.env mutations made here
  // after they have already been spawned).
  return async () => {
    await stopTestDatabase();
  };
}
