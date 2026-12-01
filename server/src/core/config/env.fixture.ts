export const requiredTestEnv: Record<string, unknown> = {
  NODE_ENV: 'test',
  DB_HOST: 'localhost',
  DB_PORT: 5432,
  DB_USERNAME: 'postgres',
  DB_PASSWORD: 'password',
  DB_DATABASE: 'testdb',
  JWT_SECRET: 'test-secret-test-secret-test-sec',
  JWT_EXPIRES_IN: '7d',
}
