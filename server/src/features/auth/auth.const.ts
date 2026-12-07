export const AUTH_SUCCESS = {
  LOGIN: 'Login successful',
  EMAIL_VERIFIED: 'Token verified successfully',
  register: (email: string) => `${email} registered successfully`,
} as const

export const AUTH_ERRORS = {
  PASSWORD_LOWERCASE: 'Password must contain a lowercase letter',
  PASSWORD_UPPERCASE: 'Password must contain an uppercase letter',
  PASSWORD_NUMBER: 'Password must contain a number',
  PASSWORD_SPECIAL: 'Password must contain a special character',
  INVALID_CREDENTIALS: 'Invalid email or password',
  INVALID_VERIFICATION_TOKEN: 'Invalid verification  token',
  VERIFICATION_TOKEN_EXPIRED: 'Verification token expired',
  EMAIL_ALREADY_VERIFIED: 'Email already verified',
} as const
