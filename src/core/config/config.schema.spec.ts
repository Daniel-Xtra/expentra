import { configValidationSchema } from './config.schema';

// Fake values only: just enough for the whole schema to pass.
const baseEnv: Record<string, string> = {
  PORT: '3200',
  REDIS_URL: 'redis://localhost:6379',
  REDIS_DISABLE_SSL: 'true',
  POSTGRES_HOST: 'localhost',
  POSTGRES_PORT: '5432',
  POSTGRES_USER: 'fake-user',
  POSTGRES_PASSWORD: 'fake-password',
  POSTGRES_DB: 'fake-db',
  POSTGRES_LOGGING: 'false',
  POSTGRES_SSL: 'false',
  JWT_SECRET: 'fake-jwt-secret-for-tests-only',
  JWT_REFRESH_SECRET: 'fake-refresh-secret-for-tests-only',
  JWT_REFRESH_EXPIRES: '7d',
  ALLOW_PUBLIC_REGISTRATION: 'false',
  ALLOWED_ORIGINS: 'http://localhost:3000',
  APP_URL: 'http://localhost:3000',
  CLOUDINARY_CLOUD_NAME: 'fake-cloud',
  CLOUDINARY_API_KEY: 'fake-key',
  CLOUDINARY_API_SECRET: 'fake-secret',
  CLOUDINARY_RECEIPT_FOLDER: 'fake-folder',
  APPROVAL_ESCALATION_DELAY_HOURS: '24',
  BUDGET_TIMEZONE: 'UTC',
  BUDGET_ALERT_THRESHOLD_PERCENT: '80',
  LOG_HTTP_REQUESTS: 'false',
  RUN_MIGRATIONS: 'false',
  RUN_SEED: 'false',
  SEED_SUPER_ADMIN_EMAIL: 'admin@example.com',
  SEED_SUPER_ADMIN_FIRST_NAME: 'Fake',
  SEED_SUPER_ADMIN_LAST_NAME: 'Admin',
};

function validate(overrides: Record<string, string>) {
  return configValidationSchema.validate(
    { ...baseEnv, ...overrides },
    { allowUnknown: true, abortEarly: false },
  );
}

function errorKeys(overrides: Record<string, string>): string[] {
  const { error } = validate(overrides);
  return error?.details.map((detail) => detail.path.join('.')) ?? [];
}

describe('configValidationSchema ALLOW_DEV_OPAQUE_TOKEN', () => {
  it.each([
    ['production', { NODE_ENV: 'production', ALLOW_DEV_OPAQUE_TOKEN: 'true' }],
    ['unset', { ALLOW_DEV_OPAQUE_TOKEN: 'true' }],
    ['staging', { NODE_ENV: 'staging', ALLOW_DEV_OPAQUE_TOKEN: 'true' }],
    [
      'production ("TRUE")',
      { NODE_ENV: 'production', ALLOW_DEV_OPAQUE_TOKEN: 'TRUE' },
    ],
  ])('rejects true when NODE_ENV is %s', (_label, env) => {
    expect(errorKeys(env)).toEqual(['ALLOW_DEV_OPAQUE_TOKEN']);
  });

  it.each([
    ['development', 'true'],
    ['test', 'true'],
    ['production', 'false'],
  ])('accepts NODE_ENV=%s with the flag %s', (nodeEnv, flag) => {
    expect(
      errorKeys({ NODE_ENV: nodeEnv, ALLOW_DEV_OPAQUE_TOKEN: flag }),
    ).toEqual([]);
  });

  it('defaults to false in production when unset', () => {
    const { error, value } = validate({ NODE_ENV: 'production' });

    expect(error).toBeUndefined();
    expect(value).toMatchObject({ ALLOW_DEV_OPAQUE_TOKEN: false });
  });
});
