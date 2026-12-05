import { logger } from '@/core/logger'
import type { Mailer, MailMessage } from './mail.type'

export const createConsoleMailer = (): Mailer => {
  const send = async (message: MailMessage) => {
    logger.info('Mail not sent (no RESEND_API_KEY)', { ...message })
  }

  return { send }
}
