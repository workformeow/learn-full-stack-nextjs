import { hash } from 'bcryptjs'
import { describe, expect, it, vi } from 'vitest'
import { BadRequestError, ConflictError, UnauthorizedError } from '@/core/error'
import type { Mailer } from '@/core/mail'
import { useTestDb } from '@/core/testing'
import { ERRORS } from '@/shared/consts'
import { createAuthRepository } from './auth.repository'
import { createAuthService } from './auth.service'
import type { RegisterInput } from './auth.schema'

const db = useTestDb()
const authRepo = createAuthRepository(db)
const mailer: Mailer = { send: vi.fn() }
const authService = createAuthService({ authRepo, mailer })

const input: RegisterInput = {
  email: 'john@test.com',
  password: 'secret123',
  name: 'John Doe',
}

const PASSWORD = 'Secret123!'
const seedUser = async (email = 'john@test.com') =>
  authRepo.create({
    email,
    password: await hash(PASSWORD, 4),
    name: 'John Doe',
    emailVerificationToken: null,
    emailVerificationTokenExpires: null,
  })

describe('authService.register', () => {
  it('creates a user and returns a token', async () => {
    const result = await authService.register(input)

    expect(result.user.email).toBe(input.email)
    expect(result.user.name).toBe(input.name)
    expect(result.token).toBeDefined()
    expect(mailer.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'john@test.com',
        html: expect.stringContaining('/verify-email?token=') as string,
      })
    )
  })

  it('throws ConflictError when email already exists', async () => {
    await authService.register(input)
    const error = await authService.register(input).catch((err: unknown) => err)

    expect(error).toBeInstanceOf(ConflictError)
    expect((error as ConflictError).message).toBe(ERRORS.alreadyExists('Email'))
  })

  it('never returns the password in the user', async () => {
    await authService.register(input)
    const result = await authService.login({ email: input.email, password: input.password })

    expect(result.user).not.toHaveProperty('password')
  })
})

describe('authService.login', () => {
  it('returns the user and a token for valid credentials', async () => {
    const user = await seedUser()
    const result = await authService.login({ email: user.email, password: PASSWORD })

    expect(result.user.id).toBe(user.id)
    expect(result.token).toBeDefined()
  })

  it('throws UnauthorizedError for a wrong password', async () => {
    const user = await seedUser()
    const error = await authService
      .login({ email: user.email, password: 'Wrong123!' })
      .catch((err: unknown) => err)

    expect(error).toBeInstanceOf(UnauthorizedError)
  })

  it('throws UnauthorizedError for an unknown email', async () => {
    const error = await authService
      .login({ email: 'nobody@test.com', password: PASSWORD })
      .catch((err: unknown) => err)

    expect(error).toBeInstanceOf(UnauthorizedError)
  })
})

describe('verifyEmail', () => {
  const TOKEN = 'a'.repeat(64)
  const seedUnverified = async (expires: Date) => {
    await authRepo.create({
      email: 'verify@example.com',
      password: 'hash',
      name: null,
      emailVerificationToken: TOKEN,
      emailVerificationTokenExpires: expires,
    })
  }

  it('marks the email verified and clears the token', async () => {
    await seedUnverified(new Date(Date.now() + 60_000))
    await authService.verifyEmail({ token: TOKEN })

    const again = await authRepo.findVerificationByToken(TOKEN)
    expect(again).toBeNull()
  })

  it('rejects an unknown token', async () => {
    const error = await authService.verifyEmail({ token: TOKEN }).catch((err: unknown) => err)

    expect(error).toBeInstanceOf(BadRequestError)
  })

  it('rejects an expired token', async () => {
    await seedUnverified(new Date(Date.now() - 60_000))
    const error = await authService.verifyEmail({ token: TOKEN }).catch((err: unknown) => err)

    expect(error).toBeInstanceOf(BadRequestError)
  })
})
