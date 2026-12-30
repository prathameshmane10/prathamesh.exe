import { contactAction, contactEndpoint, contactLimits, validEmail, validateContact } from '../shared/contact.ts'

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  TURNSTILE_SECRET_KEY?: string
  RESEND_API_KEY?: string
  CONTACT_FROM_EMAIL?: string
  CONTACT_TO_EMAIL?: string
}

const unavailable = 'The contact form is temporarily unavailable. Please try again later.'
const invalidForm = 'Check your name, email and message, then try again.'
const verificationFailed = 'Verification expired or failed. Please complete it again.'
const deliveryFailed = 'Your message could not be confirmed. Please try again.'

function json(status: number, body: { ok: boolean; error?: string }, headers?: HeadersInit) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
}

function fail(status: number, error: string) {
  return json(status, { ok: false, error })
}

async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get('Content-Length')) > contactLimits.body) {
    throw new RangeError()
  }
  const reader = request.body?.getReader()
  if (!reader) throw new SyntaxError()

  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let text = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return JSON.parse(text + decoder.decode())
      bytes += value.byteLength
      if (bytes > contactLimits.body) throw new RangeError()
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

async function handleContact(request: Request, env: Env, send: typeof fetch): Promise<Response> {
  const url = new URL(request.url)
  if (request.method !== 'POST') {
    return json(405, { ok: false, error: 'Use POST to submit the contact form.' }, { Allow: 'POST' })
  }
  const origin = request.headers.get('Origin')
  if ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return fail(403, 'Open the portfolio directly to send a message.')
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return fail(415, 'This endpoint accepts JSON only.')
  }

  let payload: unknown
  try {
    payload = await readJson(request)
  } catch (error) {
    return error instanceof RangeError
      ? fail(413, 'The message is too large.')
      : fail(400, 'The request contains invalid JSON.')
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return fail(400, invalidForm)
  const { name, email, message, website, token, submissionId } = payload as Record<string, unknown>
  if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string' ||
      website !== '' || typeof submissionId !== 'string' ||
      !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(submissionId) ||
      Object.keys(validateContact({ name, email, message })).length) {
    return fail(400, invalidForm)
  }

  const secret = env.TURNSTILE_SECRET_KEY?.trim()
  const apiKey = env.RESEND_API_KEY?.trim()
  const from = env.CONTACT_FROM_EMAIL?.trim()
  const to = env.CONTACT_TO_EMAIL?.trim()
  if (!secret || !apiKey || !from || !to || !validEmail(from) || !validEmail(to)) {
    return fail(503, unavailable)
  }
  if (typeof token !== 'string' || !token.trim() || token.length > contactLimits.token) {
    return fail(400, verificationFailed)
  }

  try {
    const verification = await send('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    })
    if (!verification.ok) return fail(503, unavailable)
    const result = await verification.json() as {
      success?: boolean
      hostname?: string
      action?: string
      'error-codes'?: string[]
    }
    if (result['error-codes']?.some((code) =>
      ['missing-input-secret', 'invalid-input-secret', 'internal-error'].includes(code))) {
      return fail(503, unavailable)
    }
    if (result.success !== true || result.hostname !== url.hostname || result.action !== contactAction) {
      return fail(403, verificationFailed)
    }
  } catch {
    return fail(503, unavailable)
  }

  try {
    const delivery = await send('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `portfolio-contact/${submissionId}`,
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email.trim(),
        subject: 'Portfolio contact message',
        text: `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`,
      }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    })
    if (!delivery.ok) return fail(502, deliveryFailed)
    const result = await delivery.json() as { id?: string }
    if (typeof result.id !== 'string' || !result.id) return fail(502, deliveryFailed)
    return json(200, { ok: true })
  } catch {
    return fail(502, deliveryFailed)
  }
}

export function handleRequest(request: Request, env: Env, send: typeof fetch = fetch) {
  if (new URL(request.url).pathname === contactEndpoint) return handleContact(request, env, send)
  return env.ASSETS.fetch(request)
}

export default {
  fetch(request: Request, env: Env) {
    return handleRequest(request, env)
  },
}
