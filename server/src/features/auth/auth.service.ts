import { hash } from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { ConflictError } from '@/core/error'
import { generateToken } from '@/core/security'
import { ERRORS } from '@/shared/consts'
import type { NewUser, RegisterData } from './auth.entity'
import type { AuthRepository } from './auth.repository'
import type { RegisterInput } from './auth.schema'

type AuthServiceDeps = {
  authRepo: AuthRepository
}

const SALT_ROUNDS = 12

export const createAuthService = ({ authRepo }: AuthServiceDeps) => {
  const register = async (body: RegisterInput) => {
    const { email, password, name } = body

    const existing = await authRepo.findByEmail(email)
    if (existing) throw new ConflictError(ERRORS.alreadyExists('Email'))

    const verificationToken = randomBytes(32).toString('hex')
    const tokenExpires = new Date()
    tokenExpires.setHours(tokenExpires.getHours() + 24)

    const hashPassword = await hash(password, SALT_ROUNDS)
    const newUser: NewUser = {
      email,
      password: hashPassword,
      name: name,
      emailVerificationToken: verificationToken,
      emailVerificationTokenExpires: tokenExpires,
    }

    const authUser = await authRepo.create(newUser)
    const token = await generateToken(authUser.id, authUser.email)
    const data: RegisterData = {
      user: authUser,
      token,
    }

    return data
  }

  return {
    register,
  }
}

export type AuthService = ReturnType<typeof createAuthService>
