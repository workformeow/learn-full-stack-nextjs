import type { Mailer } from './mail.type'

export const createRedirectMailer = (mailer: Mailer, redirectTo: string): Mailer => {
  const send: Mailer['send'] = async (message) => {
    await mailer.send({
      ...message,
      to: redirectTo,
      subject: `[to: ${message.to}] ${message.subject}`,
    })
  }

  return { send }
}
