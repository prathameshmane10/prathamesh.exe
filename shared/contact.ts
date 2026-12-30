export const contactAction = 'portfolio_contact'
export const contactEndpoint = '/api/contact'
export const contactLimits = { name: 100, email: 254, message: 3000, token: 2048, body: 24 * 1024 }

export interface ContactFields {
  name: string
  email: string
  message: string
}

export type ContactErrors = Partial<Record<keyof ContactFields, string>>

export function validEmail(email: string) {
  if (email.length > contactLimits.email) return false
  const [local, domain, ...rest] = email.split('@')
  if (!local || !domain || rest.length || local.length > 64 || local.includes('..')) return false
  return /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+$/i.test(local) &&
    !local.startsWith('.') && !local.endsWith('.') &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(domain)
}

export function validateContact(fields: ContactFields): ContactErrors {
  const errors: ContactErrors = {}
  if (!fields.name.trim() || fields.name.length > contactLimits.name || /[\r\n]/.test(fields.name)) {
    errors.name = `Enter a name of 1 to ${contactLimits.name} characters.`
  }
  if (fields.email.length > contactLimits.email || !validEmail(fields.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (!fields.message.trim() || fields.message.length > contactLimits.message) {
    errors.message = `Enter a message of 1 to ${contactLimits.message} characters.`
  }
  return errors
}
