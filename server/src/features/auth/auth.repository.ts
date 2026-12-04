import { User } from '@/core/database'
import type { NewUser, PublicUser, UserCredentials } from './auth.entity'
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

export const createAuthRepository = (dataSource: DataSource) => {
  const repo = () => dataSource.getRepository(User)

  const existsByEmail = async (email: string): Promise<boolean> => repo().existsBy({ email })

  const findCredentialsByEmail = async (email: string): Promise<UserCredentials | null> => {
    const user = await repo().findOneBy({ email })
    if (!user) return null

    return toUserCredentials(user)
  }

  const create = async (data: NewUser): Promise<PublicUser> => {
    const draft = repo().create(data)
    const user = await repo().save(draft)

    return toPublicUser(user)
  }

  const updateLastLogin = async (userId: string) => {
    await repo().update(userId, { lastLogin: new Date() })
  }

  return {
    existsByEmail,
    findCredentialsByEmail,
    create,
    updateLastLogin,
  }
}

export type AuthRepository = ReturnType<typeof createAuthRepository>
