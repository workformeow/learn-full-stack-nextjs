import { createApp } from '@/app'
import { env } from '@/core/config'
import { connectDatabase } from '@/core/database'
import { startServer } from '@/core/server'

await connectDatabase()
startServer(createApp(), env.PORT)
