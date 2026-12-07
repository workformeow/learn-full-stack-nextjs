import { HttpStatus } from '@/shared/consts'
import { createResponse } from '@/shared/utils'
import { AUTH_SUCCESS } from './auth.const'
import type { LoginInput, RegisterInput, VerifyEmailInput } from './auth.schema'
import type { AuthService } from './auth.service'
import type { Request, Response } from 'express'

export const createAuthController = (authService: AuthService) => {
  const register = async (req: Request<unknown, unknown, RegisterInput>, res: Response) => {
    const data = await authService.register(req.body)
    const response = createResponse(AUTH_SUCCESS.register(data.user.email), data)

    res.status(HttpStatus.CREATED).json(response)
  }

  const login = async (req: Request<unknown, unknown, LoginInput>, res: Response) => {
    const data = await authService.login(req.body)
    const response = createResponse(AUTH_SUCCESS.LOGIN, data)

    res.status(HttpStatus.OK).json(response)
  }

  const verifyEmail = async (req: Request<unknown, unknown, VerifyEmailInput>, res: Response) => {
    await authService.verifyEmail(req.body)
    const response = createResponse(AUTH_SUCCESS.EMAIL_VERIFIED)

    res.status(HttpStatus.OK).json(response)
  }

  return { register, login, verifyEmail }
}

export type AuthController = ReturnType<typeof createAuthController>
