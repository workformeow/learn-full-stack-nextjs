export const AUTH_SUCCESS = {
  LOGIN: 'Login successful',
  EMAIL_VERIFIED: 'Email verified successfully',
  VERIFICATION_EMAIL_SENT:
    'If the email is registered and not yet verified, a verification link has been sent',
  register: (email: string) => `${email} registered successfully`,
} as const

export const AUTH_ERRORS = {
  PASSWORD_LOWERCASE: 'Password must contain a lowercase letter',
  PASSWORD_UPPERCASE: 'Password must contain an uppercase letter',
  PASSWORD_NUMBER: 'Password must contain a number',
  PASSWORD_SPECIAL: 'Password must contain a special character',
  INVALID_CREDENTIALS: 'Invalid email or password',
  INVALID_VERIFICATION_TOKEN: 'Invalid verification token',
  VERIFICATION_TOKEN_EXPIRED: 'Verification token expired',
} as const
