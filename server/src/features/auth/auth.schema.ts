import z from 'zod'
import { ERRORS } from '@/shared/consts'
import { emailField, opionalString } from '@/shared/utils'
import { AUTH_ERRORS } from './auth.const'

const PASSWORD_MIN = 8
const PASSWORD_MAX = 72
const NAME_MAX = 100
const TOKEN_PATTERN = /^[0-9a-f]{64}$/

const email = emailField()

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

const name = opionalString('Name', NAME_MAX)

const token = z
  .string({ error: ERRORS.requiredField('Token') })
  .trim()
  .min(1, { error: ERRORS.requiredField('Token'), abort: true })
  .regex(TOKEN_PATTERN, ERRORS.invalidField('Token'))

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

export const authSchema = {
  register: { body: registerBody },
  login: { body: loginBody },
  verifyEmail: { body: verifyEmailBody },
} as const

export type RegisterInput = z.infer<typeof registerBody>
export type LoginInput = z.infer<typeof loginBody>
export type VerifyEmailInput = z.infer<typeof verifyEmailBody>
