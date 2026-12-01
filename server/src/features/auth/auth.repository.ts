import { User } from '@/core/database'
import type { NewUser, NormalizedUser } from './auth.entity'
import type { DataSource } from 'typeorm'

const normalizedUser = (user: User): NormalizedUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt,
})

export const createAuthRepository = (dataSource: DataSource) => {
  const repo = () => dataSource.getRepository(User)

  const findByEmail = async (email: string): Promise<NormalizedUser | null> => {
    const user = await repo().findOneBy({ email })
    if (!user) return null

    return normalizedUser(user)
  }

  const create = async (data: NewUser): Promise<NormalizedUser> => {
    const draft = repo().create(data)
    const user = await repo().save(draft)

    return normalizedUser(user)
  }

  return {
    findByEmail,
    create,
  }
}

export type AuthRepository = ReturnType<typeof createAuthRepository>
