// Vitest calls the function returned from globalSetup() as the teardown
// step, so this file is not wired directly into vitest.config.js. It exists
// as an explicit, separately testable entry point for the same shutdown
// logic and is safe to invoke a second time if needed.
export default async function globalTeardown() {
  const { stopTestDatabase } = await import('./testDatabase.js');
  await stopTestDatabase();
}
