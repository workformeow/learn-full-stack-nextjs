import { afterAll, beforeAll, beforeEach } from 'vitest'
import { dataSource } from '@/core/database'
import type { DataSource } from 'typeorm'

export const useTestDb = (): DataSource => {
  beforeAll(async () => {
    await dataSource.initialize()
  })

  beforeEach(async () => {
    const tables = dataSource.entityMetadatas.map((m) => `"${m.tableName}"`).join(', ')
    await dataSource.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`)
  })

  afterAll(async () => {
    await dataSource.destroy()
  })

  return dataSource
}
