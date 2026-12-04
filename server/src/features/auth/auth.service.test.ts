import { describe, expect, it } from 'vitest'
import { ConflictError } from '@/core/error'
import { useTestDb } from '@/core/testing'
import { ERRORS } from '@/shared/consts'
import { createAuthRepository } from './auth.repository'
import { createAuthService } from './auth.service'
import type { RegisterInput } from './auth.schema'

const db = useTestDb()
const authRepo = createAuthRepository(db)
const authService = createAuthService({ authRepo })

const input: RegisterInput = {
  email: 'JohnDoe@test.com',
  password: 'secret123',
  name: 'John Doe',
}

describe('authService.register', () => {
  it('creates a user and returns a token', async () => {
    const result = await authService.register(input)

    expect(result.user.email).toBe(input.email)
    expect(result.user.name).toBe(input.name)
    expect(result.token).toBeDefined()
  })

  it('throws ConflictError when email already exists', async () => {
    await authService.register(input)
    const error = await authService.register(input).catch((error: unknown) => error)

    expect(error).toBeInstanceOf(ConflictError)
    expect((error as ConflictError).message).toBe(ERRORS.alreadyExists('Email'))
  })
})
