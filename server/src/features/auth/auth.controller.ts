import { HttpStatus, SUCCESS } from '@/shared/consts'
import { createResponse } from '@/shared/utils'
import type { RegisterInput } from './auth.schema'
import type { AuthService } from './auth.service'
import type { Request, Response } from 'express'

export const createAuthController = (authService: AuthService) => {
  const register = async (req: Request<unknown, unknown, RegisterInput>, res: Response) => {
    const data = await authService.register(req.body)
    const response = createResponse(SUCCESS.create(data.user.email), data)
    res.status(HttpStatus.CREATED).json(response)
  }

  return { register }
}

export type AuthController = ReturnType<typeof createAuthController>
