export const requiredTestEnv: Record<string, string> = {
  NODE_ENV: 'test',
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_USERNAME: 'user_postgres',
  DB_PASSWORD: 'pass_postgres',
  DB_DATABASE: 'testdb',
  JWT_SECRET: 'test-secret-test-secret-test-sec',
  JWT_EXPIRES_IN: '7d',
  MAIL_FROM: 'Test <test@example.com>',
}
