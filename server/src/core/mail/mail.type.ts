export type MailMessage = {
  to: string
  subject: string
  html: string
}

export type Mailer = {
  send: (message: MailMessage) => Promise<void>
}
