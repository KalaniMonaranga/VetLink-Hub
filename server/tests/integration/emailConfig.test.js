import { describe, it, expect } from 'vitest';
import { validateEnvironment } from '../../src/config/validateEnvironment.js';

const REQUIRED_BASE_ENV = {
  NODE_ENV: 'production',
  PORT: '5000',
  MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.net/vetlink_hub_production',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  CLIENT_URL: 'https://vetlink-hub.example.com',
  JWT_ACCESS_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '7d',
  CLOUDINARY_CLOUD_NAME: 'demo',
  CLOUDINARY_API_KEY: 'key',
  CLOUDINARY_API_SECRET: 'secret',
};

const REQUIRED_EMAIL_ENV = {
  SMTP_HOST: 'smtp.example.com',
  SMTP_PORT: '587',
  SMTP_USER: 'user@example.com',
  SMTP_PASSWORD: 'super-secret-password',
  EMAIL_FROM_ADDRESS: 'no-reply@example.com',
};

const withEnv = (overrides, fn) => {
  const original = {};
  const keys = Object.keys(overrides);
  for (const key of keys) {
    original[key] = process.env[key];
    if (overrides[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = overrides[key];
    }
  }
  try {
    return fn();
  } finally {
    for (const key of keys) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  }
};

describe('validateEnvironment — email configuration', () => {
  it('passes when EMAIL_ENABLED is true and all SMTP variables are valid', () => {
    withEnv({ ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV }, () => {
      expect(() => validateEnvironment()).not.toThrow();
    });
  });

  it('passes when EMAIL_ENABLED is false without any SMTP variables', () => {
    withEnv(
      {
        ...REQUIRED_BASE_ENV,
        EMAIL_ENABLED: 'false',
        SMTP_HOST: undefined,
        SMTP_PORT: undefined,
        SMTP_USER: undefined,
        SMTP_PASSWORD: undefined,
        EMAIL_FROM_ADDRESS: undefined,
      },
      () => {
        expect(() => validateEnvironment()).not.toThrow();
      }
    );
  });

  it('passes when EMAIL_ENABLED is unset (server still starts normally)', () => {
    withEnv({ ...REQUIRED_BASE_ENV, EMAIL_ENABLED: undefined }, () => {
      expect(() => validateEnvironment()).not.toThrow();
    });
  });

  it('requires SMTP_HOST when EMAIL_ENABLED is true', () => {
    withEnv({ ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, SMTP_HOST: undefined }, () => {
      expect(() => validateEnvironment()).toThrow(/SMTP_HOST/);
    });
  });

  it('requires SMTP_USER when EMAIL_ENABLED is true', () => {
    withEnv({ ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, SMTP_USER: undefined }, () => {
      expect(() => validateEnvironment()).toThrow(/SMTP_USER/);
    });
  });

  it('requires SMTP_PASSWORD when EMAIL_ENABLED is true', () => {
    withEnv({ ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, SMTP_PASSWORD: undefined }, () => {
      expect(() => validateEnvironment()).toThrow(/SMTP_PASSWORD/);
    });
  });

  it('requires EMAIL_FROM_ADDRESS when EMAIL_ENABLED is true', () => {
    withEnv(
      { ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, EMAIL_FROM_ADDRESS: undefined },
      () => {
        expect(() => validateEnvironment()).toThrow(/EMAIL_FROM_ADDRESS/);
      }
    );
  });

  it('rejects an invalid SMTP_PORT', () => {
    withEnv({ ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, SMTP_PORT: 'not-a-port' }, () => {
      expect(() => validateEnvironment()).toThrow(/SMTP_PORT/);
    });
  });

  it('rejects an out-of-range SMTP_PORT', () => {
    withEnv({ ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, SMTP_PORT: '99999' }, () => {
      expect(() => validateEnvironment()).toThrow(/SMTP_PORT/);
    });
  });

  it('rejects an invalid EMAIL_TIMEOUT_MS', () => {
    withEnv(
      { ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, EMAIL_TIMEOUT_MS: '-1' },
      () => {
        expect(() => validateEnvironment()).toThrow(/EMAIL_TIMEOUT_MS/);
      }
    );
  });

  it('rejects a negative EMAIL_MAX_RETRIES', () => {
    withEnv(
      { ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, EMAIL_MAX_RETRIES: '-1' },
      () => {
        expect(() => validateEnvironment()).toThrow(/EMAIL_MAX_RETRIES/);
      }
    );
  });

  it('never includes the SMTP password value in the validation error message', () => {
    withEnv({ ...REQUIRED_BASE_ENV, EMAIL_ENABLED: 'true', ...REQUIRED_EMAIL_ENV, SMTP_PASSWORD: undefined }, () => {
      try {
        validateEnvironment();
        expect.fail('Expected validateEnvironment to throw');
      } catch (error) {
        expect(error.message).not.toContain(REQUIRED_EMAIL_ENV.SMTP_PASSWORD);
      }
    });
  });

  it('does not require SMTP variables in test environment even when EMAIL_ENABLED is true', () => {
    withEnv(
      {
        ...REQUIRED_BASE_ENV,
        NODE_ENV: 'test',
        EMAIL_ENABLED: 'true',
        SMTP_HOST: undefined,
        SMTP_PORT: undefined,
        SMTP_USER: undefined,
        SMTP_PASSWORD: undefined,
        EMAIL_FROM_ADDRESS: undefined,
      },
      () => {
        expect(() => validateEnvironment()).not.toThrow();
      }
    );
  });
});
