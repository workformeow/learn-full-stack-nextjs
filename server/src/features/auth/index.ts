import { dataSource } from '@/core/database'
import { createAuthController } from './auth.controller'
import { createAuthRepository } from './auth.repository'
import { createAuthRouter } from './auth.routes'
import { createAuthService } from './auth.service'

const authRepo = createAuthRepository(dataSource)
const authService = createAuthService({ authRepo })
const authController = createAuthController(authService)

export const authRouter = createAuthRouter(authController)
