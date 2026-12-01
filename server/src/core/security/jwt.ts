import { errors, jwtVerify, SignJWT } from 'jose'
import { env } from '@/core/config'
import { AppError } from '@/core/error'
import { ERRORS, HttpStatus } from '@/shared/consts'

export interface AccessTokenPayload {
  sub: string
  email: string
}

const ALGORITHM = 'HS256'
const secret = new TextEncoder().encode(env.JWT_SECRET)
const expiresIn = env.JWT_EXPIRES_IN

export const generateToken = async (id: string, email: string): Promise<string> => {
  return new SignJWT({ sub: id, email })
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret)
}

export const verifyToken = async (token: string): Promise<AccessTokenPayload> => {
  const invalid = (cause?: unknown) =>
    new AppError(ERRORS.INVALID_TOKEN, HttpStatus.UNAUTHORIZED, undefined, { cause })

  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: [ALGORITHM] })
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') throw invalid()

    return { sub: payload.sub, email: payload.email }
  } catch (error) {
    if (error instanceof errors.JOSEError) throw invalid(error)
    throw error
  }
}
