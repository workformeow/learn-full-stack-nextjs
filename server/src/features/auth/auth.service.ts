import { compare, hash } from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { env } from '@/core/config'
import { BadRequestError, ConflictError, UnauthorizedError } from '@/core/error'
import { logger } from '@/core/logger'
import { verificationEmailTemplate } from '@/core/mail'
import type { Mailer } from '@/core/mail'
import { generateToken } from '@/core/security'
import { ERRORS } from '@/shared/consts'
import { AUTH_ERRORS } from './auth.const'
import type { NewUser, AuthResult } from './auth.entity'
import type { AuthRepository } from './auth.repository'
import type {
  LoginInput,
  RegisterInput,
  ResendVerificationInput,
  VerifyEmailInput,
} from './auth.schema'

type AuthServiceDeps = {
  authRepo: AuthRepository
  mailer: Mailer
}

const SALT_ROUNDS = 12
const DUMMY_HASH = await hash('dummy-password', SALT_ROUNDS)

const VERIFICATION_TOKEN_BYTES = 32
const VERIFICATION_TTL_HOURS = 24

const createVerificationToken = () => {
  const token = randomBytes(VERIFICATION_TOKEN_BYTES).toString('hex')
  const expires = new Date(Date.now() + VERIFICATION_TTL_HOURS * 60 * 60 * 1000)
  return { token, expires }
}

// http://localhost:4000/verify-email?token=...
const buildVerificationUrl = (token: string): string => {
  const url = new URL('/verify-email', env.FRONTEND_URL)
  url.searchParams.set('token', token)
  return url.toString()
}

/* --------------------------------------------------------------------------- */

export const createAuthService = ({ authRepo, mailer }: AuthServiceDeps) => {
  const sendVerificationEmail = async (email: string, token: string) => {
    const verificationUrl = buildVerificationUrl(token)

    await mailer.send({
      to: email,
      subject: 'Verify your email',
      html: verificationEmailTemplate(verificationUrl),
    })
  }

  const register = async (body: RegisterInput): Promise<AuthResult> => {
    const { email, password, name } = body

    const emailTaken = await authRepo.existsByEmail(email)
    if (emailTaken) throw new ConflictError(ERRORS.alreadyExists('Email'))

    const { token, expires } = createVerificationToken()
    const passwordHash = await hash(password, SALT_ROUNDS)
    const newUser: NewUser = {
      email,
      password: passwordHash,
      name,
      emailVerificationToken: token,
      emailVerificationTokenExpires: expires,
    }

    const authUser = await authRepo.create(newUser)

    await sendVerificationEmail(email, token).catch((error: unknown) => {
      logger.error('Failed to send verification email', { userId: authUser.id, error })
    })

    const accessToken = await generateToken(authUser.id, authUser.email)
    const data: AuthResult = {
      user: authUser,
      token: accessToken,
    }

    return data
  }

  const login = async ({ email, password }: LoginInput): Promise<AuthResult> => {
    const credentials = await authRepo.findCredentialsByEmail(email)

    const isPasswordValid = await compare(password, credentials?.passwordHash ?? DUMMY_HASH)
    if (!credentials || !isPasswordValid) {
      throw new UnauthorizedError(AUTH_ERRORS.INVALID_CREDENTIALS)
    }

    const token = await generateToken(credentials.user.id, credentials.user.email)
    await authRepo.updateLastLogin(credentials.user.id)

    const data: AuthResult = {
      user: credentials.user,
      token,
    }

    return data
  }

  const verifyEmail = async ({ token }: VerifyEmailInput) => {
    const verification = await authRepo.findVerificationByToken(token)
    if (!verification) throw new BadRequestError(AUTH_ERRORS.INVALID_VERIFICATION_TOKEN)

    if (!verification.expiresAt || verification.expiresAt < new Date()) {
      throw new BadRequestError(AUTH_ERRORS.VERIFICATION_TOKEN_EXPIRED)
    }

    await authRepo.markEmailVerified(verification.userId)
  }

  const resendVerification = async ({ email }: ResendVerificationInput) => {
    const user = await authRepo.findPublicUserByEmail(email)
    if (!user || user.isEmailVerified) return

    const { token, expires } = createVerificationToken()
    await authRepo.updateVerificationToken(user.id, token, expires)
    await sendVerificationEmail(email, token)
  }

  return {
    register,
    login,
    verifyEmail,
    resendVerification,
  }
}

export type AuthService = ReturnType<typeof createAuthService>
