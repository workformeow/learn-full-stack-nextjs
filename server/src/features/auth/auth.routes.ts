import { Router } from 'express'
import { validateRequest } from '@/core/http'
import { authSchema } from './auth.schema'
import type { AuthController } from './auth.controller'

export const createAuthRouter = (authController: AuthController) => {
  const router = Router()

  router.post('/register', validateRequest(authSchema.register), authController.register)
  router.post('/login', validateRequest(authSchema.login), authController.login)
  router.post('/verify-email', validateRequest(authSchema.verifyEmail), authController.verifyEmail)
  router.post(
    '/resend-verify',
    validateRequest(authSchema.resendVerification),
    authController.resendVerification
  )

  return router
}
