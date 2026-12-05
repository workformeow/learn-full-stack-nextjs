import { renderMailLayout } from './base-email-template'

export const verificationEmailTemplate = (verificationUrl: string): string => {
  const content = {
    title: 'Verify your email',
    body: `
      <p>Thanks for signing up! Please confirm your email address to activate your account.</p>
      <p>This link will expire in 24 hours.</p>
    `,
    buttonText: 'Verify email',
    buttonUrl: verificationUrl,
  }

  return renderMailLayout(content)
}
