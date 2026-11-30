import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { startTestServer, createUser, User } from './helpers.js'

let t
before(async () => { t = await startTestServer('auth') })
after(async () => { await t.close() })

const valid = { name: 'Ayesha Khan', email: 'ayesha@test.com', password: 'secret123' }

describe('POST /api/auth/register', () => {
  it('creates an account and returns a token without the password', async () => {
    const res = await t.api('POST', '/api/auth/register', { body: valid })
    assert.equal(res.status, 201)
    assert.ok(res.body.token)
    assert.equal(res.body.user.email, 'ayesha@test.com')
    assert.equal(res.body.user.role, 'customer')
    assert.equal(res.body.user.password, undefined)
  })

  it('stores a bcrypt hash, never the real password', async () => {
    const saved = await User.findOne({ email: 'ayesha@test.com' }).select('+password')
    assert.notEqual(saved.password, 'secret123')
    assert.ok(saved.password.startsWith('$2'))
    assert.ok(await bcrypt.compare('secret123', saved.password))
  })

  it('ignores a "role" sent by the client (nobody can register as admin)', async () => {
    const res = await t.api('POST', '/api/auth/register', {
      body: { name: 'Sneaky', email: 'sneaky@test.com', password: 'secret123', role: 'admin' },
    })
    assert.equal(res.status, 201)
    assert.equal(res.body.user.role, 'customer')
  })

  it('rejects an email that is already used, ignoring upper/lower case', async () => {
    const res = await t.api('POST', '/api/auth/register', { body: { ...valid, email: 'AYESHA@test.com' } })
    assert.equal(res.status, 409)
    assert.match(res.body.error, /already exists/)
  })

  it('validates the input with readable messages', async () => {
    const short = await t.api('POST', '/api/auth/register', { body: { ...valid, email: 'x@test.com', password: '123' } })
    assert.equal(short.status, 400)
    assert.equal(short.body.error, 'Password must be at least 8 characters')

    const badEmail = await t.api('POST', '/api/auth/register', { body: { ...valid, email: 'not-an-email' } })
    assert.equal(badEmail.status, 400)
    assert.equal(badEmail.body.error, 'Enter a valid email address')

    const noName = await t.api('POST', '/api/auth/register', { body: { email: 'a@test.com', password: 'secret123' } })
    assert.equal(noName.status, 400)
    assert.equal(noName.body.error, 'Name is required')
    assert.ok(Array.isArray(noName.body.details))
  })
})

describe('POST /api/auth/login', () => {
  it('logs in with the right password', async () => {
    const res = await t.api('POST', '/api/auth/login', { body: { email: 'ayesha@test.com', password: 'secret123' } })
    assert.equal(res.status, 200)
    assert.ok(res.body.token)
  })

  it('gives the SAME error for a wrong password and an unknown email', async () => {
    const wrong = await t.api('POST', '/api/auth/login', { body: { email: 'ayesha@test.com', password: 'nope-nope' } })
    const unknown = await t.api('POST', '/api/auth/login', { body: { email: 'ghost@test.com', password: 'secret123' } })
    assert.equal(wrong.status, 401)
    assert.equal(unknown.status, 401)
    assert.equal(wrong.body.error, unknown.body.error)
  })

  it('is not fooled by a NoSQL injection attempt', async () => {
    const res = await t.api('POST', '/api/auth/login', { body: { email: { $ne: null }, password: { $ne: null } } })
    assert.equal(res.status, 400)
  })
})

describe('GET and PATCH /api/auth/me', () => {
  it('needs a valid token', async () => {
    assert.equal((await t.api('GET', '/api/auth/me')).status, 401)
    assert.equal((await t.api('GET', '/api/auth/me', { token: 'garbage' })).status, 401)
  })

  it('returns the logged-in user', async () => {
    const { token, user } = await createUser({ name: 'Me Myself' })
    const res = await t.api('GET', '/api/auth/me', { token })
    assert.equal(res.status, 200)
    assert.equal(res.body.user.email, user.email)
  })

  it('rejects a token that belongs to a deleted account', async () => {
    const { token, user } = await createUser()
    await User.deleteOne({ _id: user._id })
    assert.equal((await t.api('GET', '/api/auth/me', { token })).status, 401)
  })

  it('saves name, phone and address for checkout', async () => {
    const { token } = await createUser()
    const res = await t.api('PATCH', '/api/auth/me', {
      token,
      body: { name: 'New Name', phone: '+92 300 1111111', address: 'House 1, Street 2, Islamabad' },
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.user.phone, '+92 300 1111111')
  })

  it('cannot change role or email through the profile', async () => {
    const { token, user } = await createUser()
    const res = await t.api('PATCH', '/api/auth/me', { token, body: { role: 'admin', email: 'new@test.com', name: 'Still Me' } })
    assert.equal(res.status, 200)
    assert.equal(res.body.user.role, 'customer')
    assert.equal(res.body.user.email, user.email)
  })

  it('validates the phone number', async () => {
    const { token } = await createUser()
    assert.equal((await t.api('PATCH', '/api/auth/me', { token, body: { phone: 'abc' } })).status, 400)
  })
})
