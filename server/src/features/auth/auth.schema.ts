import z from 'zod'
import { ERRORS } from '@/shared/consts'
import { AUTH_ERRORS } from './auth.const'

const EMAIL_MAX = 254
const PASSWORD_MIN = 8
const PASSWORD_MAX = 72
const NAME_MAX = 100

const email = z
  .string({ error: ERRORS.requiredField('Email') })
  .trim()
  .toLowerCase()
  .min(1, ERRORS.requiredField('Email'))
  .max(EMAIL_MAX, ERRORS.maxLength('Email', EMAIL_MAX))
  .pipe(z.email({ error: ERRORS.invalidField('email') }))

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

const name = z
  .string({ error: ERRORS.invalidType('Name', 'string or null') })
  .trim()
  .max(NAME_MAX, ERRORS.maxLength('Name', NAME_MAX))
  .nullable()
  .default(null)
  .transform((value) => (value === '' ? null : value))

const registerBody = z.object({
  email,
  password: newPassword,
  name: name,
})

const loginBody = z.object({
  email,
  password,
})

export const authSchema = {
  register: { body: registerBody },
  login: { body: loginBody },
} as const

export type RegisterInput = z.infer<typeof registerBody>
export type LoginInput = z.infer<typeof loginBody>
