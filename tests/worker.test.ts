import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contactAction, contactLimits } from '../shared/contact.ts'
import { handleRequest } from '../worker/index.ts'
import type { Env } from '../worker/index.ts'

const url = 'https://portfolio.example.com/api/contact'
const env: Env = {
  ASSETS: { fetch: async () => new Response('Static asset') },
  TURNSTILE_SECRET_KEY: 'test-turnstile',
  RESEND_API_KEY: 'test-resend',
  CONTACT_FROM_EMAIL: 'portfolio@example.com',
  CONTACT_TO_EMAIL: 'owner@example.com',
}
const input = {
  name: ' Test Visitor ',
  email: ' visitor@example.net ',
  message: ' Test content ',
  website: '',
  token: 'test-token',
  submissionId: '7d50f419-0c59-4c3b-b7b5-4cb124dec7fe',
}
const verified = { success: true, hostname: 'portfolio.example.com', action: contactAction }
const post = (body = JSON.stringify(input), headers: HeadersInit = { 'Content-Type': 'application/json' }) =>
  new Request(url, { method: 'POST', headers, body })

const unexpected = async () => assert.fail('Unexpected outbound request')

test('the Worker serves assets and restricts contact to same-origin JSON POSTs', async () => {
  const asset = await handleRequest(new Request('https://portfolio.example.com/'), env, unexpected)
  assert.equal(await asset.text(), 'Static asset')
  const get = await handleRequest(new Request(url), env, unexpected)
  assert.equal(get.status, 405)
  assert.equal(get.headers.get('Allow'), 'POST')
  assert.equal((await handleRequest(post(undefined, { 'Content-Type': 'text/plain' }), env, unexpected)).status, 415)
  const crossOrigin = post(undefined, { 'Content-Type': 'application/json', Origin: 'https://other.example.com' })
  assert.equal((await handleRequest(crossOrigin, env, unexpected)).status, 403)
})

test('malformed JSON, a filled honeypot, and invalid fields never reach providers', async () => {
  assert.equal((await handleRequest(post('{'), env, unexpected)).status, 400)
  for (const fields of [
    { website: 'spam' },
    { email: 'test@example.com\r\nBcc:another@example.com' },
    { email: 'a..b@example.com' },
    { name: ' ' },
    { message: '' },
    { message: 'm'.repeat(contactLimits.message + 1) },
    { submissionId: 'invalid-id' },
    { token: '' },
    { token: 't'.repeat(contactLimits.token + 1) },
  ]) {
    const response = await handleRequest(post(JSON.stringify({ ...input, ...fields })), env, unexpected)
    assert.equal(response.status, 400)
    assert.equal((await response.json()).ok, false)
  }
})

test('the Worker checks both Content-Length and the actual stream size', async () => {
  const request = post('{}', { 'Content-Type': 'application/json', 'Content-Length': String(contactLimits.body + 1) })
  assert.equal((await handleRequest(request, env, unexpected)).status, 413)
  const oversized = post(JSON.stringify({ ...input, extra: 'x'.repeat(contactLimits.body) }))
  assert.equal((await handleRequest(oversized, env, unexpected)).status, 413)
})

test('an unconfigured Worker reports unavailability', async () => {
  const response = await handleRequest(post(), { ASSETS: env.ASSETS }, unexpected)
  assert.equal(response.status, 503)
  assert.match((await response.json()).error, /temporarily unavailable/)
})

test('failed, expired or wrong-site Turnstile results block delivery', async () => {
  for (const result of [
    { success: false, 'error-codes': ['timeout-or-duplicate'] },
    { ...verified, hostname: 'other.example.com' },
    { ...verified, action: 'other_form' },
  ]) {
    const response = await handleRequest(post(), env, async (target) => {
      assert.equal(String(target), 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
      return Response.json(result)
    })
    assert.equal(response.status, 403)
  }
})

test('verified contact uses a fixed sender and recipient and passes an idempotency key to Resend', async () => {
  const outbound: string[] = []
  const response = await handleRequest(post(JSON.stringify({
    ...input, from: 'override@example.net', to: 'override@example.net',
  })), env, async (target, init) => {
    const endpoint = String(target)
    outbound.push(endpoint)
    const body = JSON.parse(String(init?.body))
    if (endpoint.includes('turnstile')) {
      assert.deepEqual(body, { secret: env.TURNSTILE_SECRET_KEY, response: input.token })
      return Response.json(verified)
    }
    const headers = new Headers(init?.headers)
    assert.equal(headers.get('Authorization'), 'Bearer test-resend')
    assert.equal(headers.get('Idempotency-Key'), `portfolio-contact/${input.submissionId}`)
    assert.deepEqual(body, {
      from: env.CONTACT_FROM_EMAIL,
      to: [env.CONTACT_TO_EMAIL],
      reply_to: 'visitor@example.net',
      subject: 'Portfolio contact message',
      text: 'Name: Test Visitor\nEmail: visitor@example.net\n\nTest content',
    })
    return Response.json({ id: 'mock-email' })
  })
  assert.deepEqual(outbound, ['https://challenges.cloudflare.com/turnstile/v0/siteverify', 'https://api.resend.com/emails'])
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.deepEqual(await response.json(), { ok: true })
})

test('provider errors and invalid provider responses return safe failures', async () => {
  const inaccessible = await handleRequest(post(), env, async () => { throw new Error('private-provider-error') })
  assert.equal(inaccessible.status, 503)
  assert.doesNotMatch(await inaccessible.text(), /private-provider-error/)

  for (const providerResponse of [
    Response.json({ error: 'private-email details' }, { status: 429 }),
    Response.json({}),
  ]) {
    const response = await handleRequest(post(), env, async (target) =>
      String(target).includes('turnstile') ? Response.json(verified) : providerResponse)
    assert.equal(response.status, 502)
    assert.doesNotMatch(await response.text(), /private-email|Test content/)
  }
})
