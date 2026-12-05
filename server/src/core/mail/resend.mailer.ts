import { Resend } from 'resend'
import type { Mailer, MailMessage } from './mail.type'

type ResendMailerOptions = {
  apiKey: string
  from: string
}

export const createResendMailer = ({ apiKey, from }: ResendMailerOptions): Mailer => {
  const resend = new Resend(apiKey)
  const send = async (message: MailMessage) => {
    const { error } = await resend.emails.send({ from, ...message })
    if (error) throw new Error(`Resend failed: ${error.message}`)
  }

  return { send }
}
