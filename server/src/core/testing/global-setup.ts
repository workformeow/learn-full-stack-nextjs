import { Client } from 'pg'
import { requiredTestEnv } from './env'

const TEST_DB = requiredTestEnv.DB_DATABASE

const runAdminQuery = async (sql: string) => {
  const client = new Client({
    host: requiredTestEnv.DB_HOST,
    port: Number(requiredTestEnv.DB_PORT),
    user: requiredTestEnv.DB_USERNAME,
    password: requiredTestEnv.DB_PASSWORD,
    database: 'postgres',
  })

  await client.connect()
  await client.query(sql)
  await client.end()
}

export async function setup() {
  await runAdminQuery(`DROP DATABASE IF EXISTS "${TEST_DB}" WITH (FORCE)`)
  await runAdminQuery(`CREATE DATABASE "${TEST_DB}"`)
}

export async function teardown() {
  await runAdminQuery(`DROP DATABASE IF EXISTS "${TEST_DB}" WITH (FORCE)`)
}
