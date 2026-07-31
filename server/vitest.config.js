import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: './tests/setup/globalSetup.js',
    setupFiles: ['./tests/setup/testSetupFile.js'],
    environment: 'node',
    pool: 'forks',
    singleFork: true,
    // fileParallelism defaults to true, which lets Vitest cycle test files
    // through separate forked processes even with singleFork/isolate set.
    // Each fork got its own mongoose connection + background index builds
    // against the shared in-memory replica set, causing intermittent
    // "user not found" reads immediately after a user was created in a
    // different fork. Disabling it forces every file onto one persistent
    // process so the connection and models are truly shared.
    fileParallelism: false,
    // All test files share one Node module registry (and therefore one live
    // mongoose connection) so the connection made in the first file's
    // beforeAll remains valid for every subsequent file in the run.
    isolate: false,
    testTimeout: 20000,
    hookTimeout: 30000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/**/*.js'],
      exclude: [
        'src/**/*.model.js',
        'src/config/**',
        'src/**/*.routes.js',
      ],
      thresholds: {
        statements: 75,
        branches: 65,
        functions: 75,
        lines: 75,
      },
    },
  },
});
