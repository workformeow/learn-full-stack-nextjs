import { logger } from '@/core/logger'
import type { Mailer, MailMessage } from './mail.type'

const extractLinks = (html: string): string[] => {
  const links = [...html.matchAll(/href="([^"]+)"/g)].map((match) =>
    match[1].replaceAll('&amp;', '&')
  )
  return [...new Set(links)] // ปุ่มกับลิงก์สำรองชี้ที่เดียวกัน → เหลือตัวเดียว
}

export const createConsoleMailer = (): Mailer => {
  const send = async ({ to, subject, html }: MailMessage) => {
    logger.info('Mail not sent (no RESEND_API_KEY)', { to, subject, links: extractLinks(html) })
  }

  return { send }
}
