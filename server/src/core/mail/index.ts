import { env } from '@/core/config'
import { AppEnv } from '@/shared/types'
import { createConsoleMailer } from './console.mailer'
import { createRedirectMailer } from './redirect.mailer'
import { createResendMailer } from './resend.mailer'
import type { Mailer } from './mail.type'

export type { Mailer, MailMessage } from './mail.type'
export { escapeHtml, renderMailLayout } from './templates/base-email-template'
export { verificationEmailTemplate } from './templates/verification-email'

const createMailer = (): Mailer => {
  const { RESEND_API_KEY, MAIL_FROM, MAIL_REDIRECT_TO, NODE_ENV } = env

  if (NODE_ENV === AppEnv.PRODUCTION && RESEND_API_KEY) {
    return createResendMailer({ apiKey: RESEND_API_KEY, from: MAIL_FROM })
  }

  if (RESEND_API_KEY && MAIL_REDIRECT_TO) {
    const resend = createResendMailer({ apiKey: RESEND_API_KEY, from: MAIL_FROM })
    return createRedirectMailer(resend, MAIL_REDIRECT_TO)
  }

  return createConsoleMailer()
}

export const mailer = createMailer()
