import type { User } from '@/core/database'

export type NewUser = Pick<
  User,
  'email' | 'password' | 'name' | 'emailVerificationToken' | 'emailVerificationTokenExpires'
>

export type NormalizedUser = Pick<User, 'id' | 'email' | 'name' | 'isEmailVerified' | 'createdAt'>

export type RegisterData = {
  user: NormalizedUser
  token: string
}
