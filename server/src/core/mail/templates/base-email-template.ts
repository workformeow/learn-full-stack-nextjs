// Shared HTML layout for every email: header, card, optional button, footer.
// Each template (e.g. verification-email.ts) passes its own content here.
//
// Email clients have limited CSS support:
// - layout uses tables + inline styles (works everywhere, Outlook included)
// - <style> in <head> only styles the `body` HTML a template passes in (p, a, ul);
//   Gmail, Apple Mail and most modern clients apply it, older Outlook ignores it.

const APP_NAME = 'Video Summarizer'

export type EmailTemplateContent = {
  title: string
  /** Trusted HTML written by a template. Escape any user value before putting it here. */
  body: string
  buttonText?: string
  buttonUrl?: string
  footer?: string
}

// ── Theme ──────────────────────────────────────────────────────────────────────

const colors = {
  page: '#f4f5f7',
  card: '#ffffff',
  border: '#e5e7eb',
  heading: '#111827',
  text: '#374151',
  muted: '#6b7280',
  primary: '#4f46e5',
  primaryText: '#ffffff',
}

const font = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

// Inline styles, one entry per element. Read top to bottom like the email itself.
const styles = {
  body: `margin: 0; padding: 0; background-color: ${colors.page}; font-family: ${font};`,
  wrapper: `width: 100%; background-color: ${colors.page}; padding: 40px 16px;`,
  container: 'width: 100%; max-width: 560px;',
  brand: `padding: 0 0 24px; font-size: 18px; font-weight: 700; color: ${colors.primary}; text-align: center;`,
  card: `background-color: ${colors.card}; border: 1px solid ${colors.border}; border-radius: 12px; padding: 40px 32px;`,
  title: `margin: 0 0 16px; font-size: 24px; font-weight: 700; line-height: 1.3; color: ${colors.heading};`,
  content: `font-size: 16px; line-height: 1.6; color: ${colors.text};`,
  buttonCell: 'padding: 24px 0 8px; text-align: center;',
  button: `display: inline-block; padding: 14px 32px; background-color: ${colors.primary}; color: ${colors.primaryText}; font-size: 16px; font-weight: 600; text-decoration: none; border-radius: 8px;`,
  fallback: `padding: 16px 0 0; font-size: 13px; line-height: 1.5; color: ${colors.muted};`,
  fallbackLink: `color: ${colors.primary}; word-break: break-all;`,
  footer: `padding: 24px 0 0; font-size: 12px; line-height: 1.5; color: ${colors.muted}; text-align: center;`,
}

// Styles for the HTML inside `body` (templates write plain <p>, <a>, <ul>).
const contentCss = `
  .content p { margin: 0 0 16px; }
  .content a { color: ${colors.primary}; }
  .content ul { margin: 0 0 16px; padding-left: 20px; }
`

// ── Helpers ────────────────────────────────────────────────────────────────────

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/**
 * Input : value: string — text that may come from a user or a URL
 * Result: string — the same text, safe to put inside HTML
 */
export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char)

/**
 * Input : text: string — button label, url: string — link
 * Result: string — a button row + the raw link for clients that block buttons
 */
const renderButton = (text: string, url: string): string => {
  const href = escapeHtml(url)

  return `
              <tr>
                <td style="${styles.buttonCell}">
                  <a href="${href}" style="${styles.button}">${escapeHtml(text)}</a>
                </td>
              </tr>
              <tr>
                <td style="${styles.fallback}">
                  If the button doesn't work, copy and paste this link into your browser:<br />
                  <a href="${href}" style="${styles.fallbackLink}">${href}</a>
                </td>
              </tr>`
}

// ── Layout ─────────────────────────────────────────────────────────────────────

/**
 * Input : content: EmailTemplateContent — title, body HTML, optional button and footer
 * Result: string — a complete HTML email
 */
export const renderMailLayout = ({
  title,
  body,
  buttonText,
  buttonUrl,
  footer,
}: EmailTemplateContent): string => {
  const button = buttonText && buttonUrl ? renderButton(buttonText, buttonUrl) : ''
  const footerText = footer ?? `© ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.`

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>${contentCss}</style>
  </head>
  <body style="${styles.body}">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${styles.wrapper}">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" style="${styles.container}">
            <tr>
              <td style="${styles.brand}">${APP_NAME}</td>
            </tr>
            <tr>
              <td style="${styles.card}">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <h1 style="${styles.title}">${escapeHtml(title)}</h1>
                      <div class="content" style="${styles.content}">${body}</div>
                    </td>
                  </tr>${button}
                </table>
              </td>
            </tr>
            <tr>
              <td style="${styles.footer}">${escapeHtml(footerText)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}
