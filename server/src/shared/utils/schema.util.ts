import z from 'zod'
import { ERRORS } from '../consts'

const EMAIL_MAX = 254

type FieldMessages = {
  required?: string
  invalid?: string
}

export const requiredString = (field: string, messages: FieldMessages = {}) => {
  const required = messages.required ?? ERRORS.requiredField(field)
  const schema = z.string({ error: required }).trim().min(1, { error: required, abort: true })

  return schema
}

export const emailField = (field = 'Email', message: FieldMessages = {}) => {
  const schema = requiredString(field, message)
    .toLowerCase()
    .max(EMAIL_MAX, { error: ERRORS.maxLength(field, EMAIL_MAX) })
    .pipe(z.email({ error: message.invalid ?? ERRORS.invalidField(field) }))

  return schema
}

export const opionalString = (filed: string, max: number) => {
  const schema = z
    .string()
    .trim()
    .max(max, { error: ERRORS.maxLength(filed, max) })
    .nullable()
    .default(null)
    .transform((value) => (value === '' ? null : value))

  return schema
}
