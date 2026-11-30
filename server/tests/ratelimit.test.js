import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer } from './helpers.js'

const contact = { type: 'contact', name: 'Sara', email: 'sara@test.com', message: 'Do you deliver to F-10 at night?' }

describe('rate limiting', () => {
  it('blocks a visitor who sends too many messages', async () => {
    const limited = await startTestServer('ratelimit', { rateLimits: true, inquiryLimit: 2 })
    try {
      const send = () => limited.api('POST', '/api/inquiries', { body: contact })
      assert.equal((await send()).status, 201)
      assert.equal((await send()).status, 201)
      const third = await send()
      assert.equal(third.status, 429)
      assert.match(third.body.error, /too many/i)
    } finally {
      await limited.close()
    }
  })
})

describe('login rate limit', () => {
  it('blocks repeated login attempts (brute-force protection)', async () => {
    const limited = await startTestServer('ratelimit_login', { rateLimits: true })
    try {
      let last
      for (let i = 0; i < 21; i++) {
        last = await limited.api('POST', '/api/auth/login', { body: { email: 'a@test.com', password: 'wrong-password' } })
      }
      assert.equal(last.status, 429)
    } finally {
      await limited.close()
    }
  })
})
