import { env } from '@/core/config'
import { createConsoleMailer } from './console.mailer'
import { createResendMailer } from './resend.mailer'

export type { Mailer, MailMessage } from './mail.type'
export { escapeHtml, renderMailLayout } from './templates/base-email-template'
export { verificationEmailTemplate } from './templates/verification-email'

export const mailer = env.RESEND_API_KEY
  ? createResendMailer({ apiKey: env.RESEND_API_KEY, from: env.MAIL_FROM })
  : createConsoleMailer()
