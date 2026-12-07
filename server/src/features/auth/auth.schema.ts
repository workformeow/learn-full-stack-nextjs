import z from 'zod'
import { ERRORS } from '@/shared/consts'
import { emailField, optionalString, requiredString } from '@/shared/utils'
import { AUTH_ERRORS } from './auth.const'

const PASSWORD_MIN = 8
const PASSWORD_MAX = 72
const NAME_MAX = 100
const TOKEN_PATTERN = /^[0-9a-f]{64}$/
const TOKEN_MAX = 64

const email = emailField()
const name = optionalString('Name', NAME_MAX)
const token = requiredString('Token', TOKEN_MAX).regex(TOKEN_PATTERN, ERRORS.invalidField('Token'))

const password = z
  .string({ error: ERRORS.requiredField('Password') })
  .min(1, { error: ERRORS.requiredField('Password'), abort: true })
  .max(PASSWORD_MAX, ERRORS.maxLength('Password', PASSWORD_MAX))

const newPassword = password
  .min(PASSWORD_MIN, {
    error: ERRORS.minLength('Password', PASSWORD_MIN),
  })
  .regex(/[a-z]/, AUTH_ERRORS.PASSWORD_LOWERCASE)
  .regex(/[A-Z]/, AUTH_ERRORS.PASSWORD_UPPERCASE)
  .regex(/\d/, AUTH_ERRORS.PASSWORD_NUMBER)
  .regex(/[^A-Za-z0-9]/, AUTH_ERRORS.PASSWORD_SPECIAL)

const registerBody = z.object({
  email,
  password: newPassword,
  name: name,
})

const loginBody = z.object({
  email,
  password,
})

const verifyEmailBody = z.object({
  token,
})

const resendVerificationBody = z.object({
  email,
})

export const authSchema = {
  register: { body: registerBody },
  login: { body: loginBody },
  verifyEmail: { body: verifyEmailBody },
  resendVerification: { body: resendVerificationBody },
} as const

export type RegisterInput = z.infer<typeof registerBody>
export type LoginInput = z.infer<typeof loginBody>
export type VerifyEmailInput = z.infer<typeof verifyEmailBody>
export type ResendVerificationInput = z.infer<typeof resendVerificationBody>
