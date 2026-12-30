import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { contactEndpoint, contactLimits, validateContact } from '../../shared/contact'
import type { ContactErrors, ContactFields } from '../../shared/contact'
import type { Link } from '../content/types'
import { Turnstile } from './Turnstile'
import type { VerificationState } from './Turnstile'

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()
const retryMessage = 'Your message could not be confirmed. Please try again.'
const inputs = [
  { name: 'name', label: 'Name', autoComplete: 'name' },
  { name: 'email', label: 'Email', autoComplete: 'email' },
  { name: 'message', label: 'Message' },
] as const

interface Contact {
  location: string
  publicEmail?: string
  links: readonly Link[]
}

export function ContactForm({ contact }: { contact: Contact }) {
  const links = contact.publicEmail
    ? [{ label: contact.publicEmail, href: `mailto:${contact.publicEmail}` }, ...contact.links]
    : contact.links

  return (
    <>
      <p>{contact.location}</p>
      {links.length > 0 && (
        <div className="contact-links">
          {links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
        </div>
      )}
      {siteKey
        ? <MessageForm siteKey={siteKey} />
        : <p>{contact.publicEmail ? 'The contact form is unavailable. You can email me directly.' : 'The contact form is currently unavailable.'}</p>}
    </>
  )
}

function MessageForm({ siteKey }: { siteKey: string }) {
  const [errors, setErrors] = useState<ContactErrors>({})
  const [problem, setProblem] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [verification, setVerification] = useState<VerificationState>('loading')
  const [token, setToken] = useState<string | null>(null)
  const [generation, setGeneration] = useState(0)
  const inflight = useRef<AbortController | null>(null)
  const submission = useRef<{ fields: string; id: string } | null>(null)
  const confirmation = useRef<HTMLParagraphElement>(null)

  useEffect(() => () => inflight.current?.abort(), [])
  useEffect(() => {
    if (status === 'sent') confirmation.current?.focus()
  }, [status])

  function resetVerification() {
    setToken(null)
    setVerification('loading')
    setGeneration((previous) => previous + 1)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inflight.current) return

    const form = event.currentTarget
    const data = new FormData(form)
    const fields: ContactFields = {
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      message: String(data.get('message') ?? ''),
    }
    const issues = validateContact(fields)
    setErrors(issues)
    setProblem('')
    const first = inputs.find(({ name }) => issues[name])
    if (first) {
      const control = form.elements.namedItem(first.name)
      if (control instanceof HTMLElement) control.focus()
      return
    }
    if (!token) {
      setProblem('Complete the verification before sending your message.')
      return
    }

    const key = JSON.stringify(fields)
    if (submission.current?.fields !== key) submission.current = { fields: key, id: crypto.randomUUID() }
    const controller = new AbortController()
    inflight.current = controller
    setStatus('sending')
    const timeout = window.setTimeout(() => controller.abort('timeout'), 20000)

    try {
      const response = await fetch(contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, token, website: data.get('website'), submissionId: submission.current.id }),
        signal: controller.signal,
      })
      const result = await response.json() as { ok?: boolean; error?: string }
      if (response.ok && result.ok === true) {
        setStatus('sent')
        return
      }
      setProblem(typeof result.error === 'string' ? result.error : retryMessage)
    } catch {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') return
      setProblem(retryMessage)
    } finally {
      window.clearTimeout(timeout)
      inflight.current = null
    }
    setStatus('idle')
    resetVerification()
  }

  if (status === 'sent') {
    return <p role="status" tabIndex={-1} ref={confirmation}>Your message was accepted for delivery. Thank you.</p>
  }

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      {inputs.map((input) => {
        const { name, label } = input
        const id = `contact-${name}`
        const attributes = {
          id,
          name,
          required: true,
          maxLength: contactLimits[name],
          readOnly: status === 'sending',
          'aria-invalid': errors[name] ? true : undefined,
          'aria-describedby': errors[name] ? `${id}-error` : undefined,
          onChange: () => setErrors((previous) => ({ ...previous, [name]: undefined })),
        }
        return (
          <div className="contact-field" key={name}>
            <label htmlFor={id}>{label}</label>
            {name === 'message'
              ? <textarea {...attributes} rows={4} />
              : <input {...attributes} autoComplete={input.autoComplete} type={name === 'email' ? 'email' : 'text'} />}
            {errors[name] && <p id={`${id}-error`} className="form-error">{errors[name]}</p>}
          </div>
        )
      })}
      <div className="contact-trap" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" name="website" type="text" autoComplete="off" tabIndex={-1} />
      </div>
      <Turnstile key={generation} siteKey={siteKey} onToken={setToken} onStatus={setVerification} />
      {verification === 'failed' && (
        <p className="form-error" role="alert">
          Verification expired or could not load.{' '}
          <button className="retry-verification" type="button" onClick={resetVerification}>Retry verification</button>
        </p>
      )}
      <button className="btn dark" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      <p role="status">
        {status === 'sending' ? 'Sending your message.' : verification === 'loading' ? 'Loading verification…' : ''}
      </p>
    </form>
  )
}
