import { compare, hash } from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { ConflictError, UnauthorizedError } from '@/core/error'
import { generateToken } from '@/core/security'
import { ERRORS } from '@/shared/consts'
import { AUTH_ERRORS } from './auth.const'
import type { NewUser, AuthResult } from './auth.entity'
import type { AuthRepository } from './auth.repository'
import type { LoginInput, RegisterInput } from './auth.schema'

type AuthServiceDeps = {
  authRepo: AuthRepository
}

const SALT_ROUNDS = 12
const DUMMY_HASH = await hash('dummy-password', SALT_ROUNDS)

export const createAuthService = ({ authRepo }: AuthServiceDeps) => {
  const register = async (body: RegisterInput): Promise<AuthResult> => {
    const { email, password, name } = body

    const emailTaken = await authRepo.existsByEmail(email)
    if (emailTaken) throw new ConflictError(ERRORS.alreadyExists('Email'))

    const verificationToken = randomBytes(32).toString('hex')
    const tokenExpires = new Date()
    tokenExpires.setHours(tokenExpires.getHours() + 24)

    const passwordHash = await hash(password, SALT_ROUNDS)
    const newUser: NewUser = {
      email,
      password: passwordHash,
      name,
      emailVerificationToken: verificationToken,
      emailVerificationTokenExpires: tokenExpires,
    }

    const authUser = await authRepo.create(newUser)
    const token = await generateToken(authUser.id, authUser.email)
    const data: AuthResult = {
      user: authUser,
      token,
    }

    return data
  }

  const login = async (body: LoginInput): Promise<AuthResult> => {
    const { email, password } = body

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

  return {
    register,
    login,
  }
}

export type AuthService = ReturnType<typeof createAuthService>
