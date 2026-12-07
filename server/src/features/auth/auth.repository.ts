import { User } from '@/core/database'
import type { EmailVerification, NewUser, PublicUser, UserCredentials } from './auth.entity'
import type { DataSource } from 'typeorm'

const toPublicUser = (user: User): PublicUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt,
})

const toUserCredentials = (user: User): UserCredentials => ({
  user: toPublicUser(user),
  passwordHash: user.password,
})

const toEmailVerification = (user: User): EmailVerification => ({
  userId: user.id,
  expiresAt: user.emailVerificationTokenExpires,
})

export const createAuthRepository = (dataSource: DataSource) => {
  const repo = () => dataSource.getRepository(User)

  const existsByEmail = async (email: string): Promise<boolean> => repo().existsBy({ email })

  const findCredentialsByEmail = async (email: string): Promise<UserCredentials | null> => {
    const user = await repo().findOneBy({ email })
    if (!user) return null

    return toUserCredentials(user)
  }

  const findVerificationByToken = async (token: string): Promise<EmailVerification | null> => {
    const user = await repo().findOneBy({ emailVerificationToken: token })
    if (!user) return null

    return toEmailVerification(user)
  }

  const findPublicUserByEmail = async (email: string): Promise<PublicUser | null> => {
    const user = await repo().findOneBy({ email })
    if (!user) return null

    return toPublicUser(user)
  }

  const create = async (data: NewUser): Promise<PublicUser> => {
    const draft = repo().create(data)
    const user = await repo().save(draft)

    return toPublicUser(user)
  }

  const updateLastLogin = async (userId: string) => {
    await repo().update(userId, { lastLogin: new Date() })
  }

  const updateVerificationToken = async (userId: string, token: string, expires: Date) => {
    await repo().update(userId, {
      emailVerificationToken: token,
      emailVerificationTokenExpires: expires,
    })
  }

  const markEmailVerified = async (userId: string) => {
    await repo().update(userId, {
      isEmailVerified: true,
      emailVerificationToken: null,
      emailVerificationTokenExpires: null,
    })
  }

  return {
    create,
    existsByEmail,
    findCredentialsByEmail,
    findVerificationByToken,
    findPublicUserByEmail,
    updateLastLogin,
    updateVerificationToken,
    markEmailVerified,
  }
}

export type AuthRepository = ReturnType<typeof createAuthRepository>
