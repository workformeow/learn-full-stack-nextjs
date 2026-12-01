import { DataSource } from 'typeorm'
import { env } from '@/core/config'
import { logger } from '@/core/logger'
import { onShutdown } from '@/core/server'
import * as schemas from './schemas'

export const dataSource = new DataSource({
  type: 'postgres',
  host: env.DB_HOST,
  port: env.DB_PORT,
  username: env.DB_USERNAME,
  password: env.DB_PASSWORD,
  database: env.DB_DATABASE,
  logging: ['query', 'error'],
  entities: Object.values(schemas),
  migrations: [],
  subscribers: [],
  synchronize: true,
})

export const connectDatabase = async () => {
  await dataSource.initialize()
  logger.info(`Postgres connected (${env.DB_HOST}:${env.DB_PORT}/${env.DB_DATABASE})`)

  onShutdown(async () => {
    await dataSource.destroy()
    logger.info('Postgres connection closed')
  })
}
