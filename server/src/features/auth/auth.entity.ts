import type { User } from '@/core/database'

export type NewUser = Pick<
  User,
  'email' | 'password' | 'name' | 'emailVerificationToken' | 'emailVerificationTokenExpires'
>

export type PublicUser = Pick<User, 'id' | 'email' | 'name' | 'isEmailVerified' | 'createdAt'>

export type UserCredentials = {
  user: PublicUser
  passwordHash: string
}

export type AuthResult = {
  user: PublicUser
  token: string
}

export type EmailVerification = {
  userId: string
  isEmailVerified: boolean
  expiresAt: Date | null
}
