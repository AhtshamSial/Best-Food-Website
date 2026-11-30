import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer } from './helpers.js'

let t
before(async () => { t = await startTestServer('security') })
after(async () => { await t.close() })

describe('public info', () => {
  it('answers the health checks', async () => {
    assert.equal((await t.api('GET', '/')).body.status, 'ok')
    assert.equal((await t.api('GET', '/api/health')).body.status, 'ok')
  })

  it('shares the pricing rules and lists with the frontend', async () => {
    const { body } = await t.api('GET', '/api/config')
    assert.equal(body.deliveryFee, 3)
    assert.equal(body.freeDeliveryOver, 50)
    assert.ok(body.categories.includes('desserts'))
    assert.deepEqual(body.orderStatuses, ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'])
  })
})

describe('security headers and CORS', () => {
  it('sends helmet security headers and hides the framework', async () => {
    const res = await t.api('GET', '/api/health')
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(res.headers.get('x-powered-by'), null)
  })

  it('allows the frontend origin, and only that origin', async () => {
    const ok = await t.api('GET', '/api/health', { headers: { Origin: 'http://localhost:5173' } })
    assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173')

    const evil = await t.api('GET', '/api/health', { headers: { Origin: 'http://evil.example' } })
    assert.equal(evil.headers.get('access-control-allow-origin'), null)
  })

  it('answers the browser preflight request', async () => {
    const res = await t.api('OPTIONS', '/api/orders', {
      headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' },
    })
    assert.ok([200, 204].includes(res.status))
    assert.match(res.headers.get('access-control-allow-headers') || '', /authorization/i)
  })
})

describe('bad requests', () => {
  it('answers unknown routes with JSON', async () => {
    const res = await t.api('GET', '/api/nothing-here')
    assert.equal(res.status, 404)
    assert.ok(res.body.error)
  })

  it('rejects broken JSON', async () => {
    const res = await t.api('POST', '/api/auth/login', { raw: '{"email": ', headers: { 'Content-Type': 'application/json' } })
    assert.equal(res.status, 400)
    assert.match(res.body.error, /not valid JSON/)
  })

  it('rejects an oversized body', async () => {
    const res = await t.api('POST', '/api/inquiries', { body: { message: 'x'.repeat(20000) } })
    assert.equal(res.status, 413)
  })

  it('never reveals internal details in an error', async () => {
    const res = await t.api('GET', '/api/dishes/not-an-id')
    assert.equal(res.status, 400)
    assert.ok(!JSON.stringify(res.body).includes('node_modules'))
  })
})
