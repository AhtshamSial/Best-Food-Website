import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, createUser, Inquiry } from './helpers.js'

let t, admin, customer
before(async () => {
  t = await startTestServer('inquiries')
  admin = await createUser({ role: 'admin' })
  customer = await createUser()
})
after(async () => { await t.close() })

const contact = { type: 'contact', name: 'Sara', email: 'sara@test.com', message: 'Do you deliver to F-10 at night?' }
const catering = {
  type: 'catering', name: 'Acme Ltd', email: 'events@acme.com', phone: '+92 300 1234567',
  message: 'We need lunch for a team of forty people.',
  details: { eventType: 'corporate', guests: 40 },
}
const chef = {
  type: 'chef', name: 'Usman', email: 'usman@test.com',
  message: 'I have five years of experience in busy kitchens.',
  details: { position: 'Chef', experienceYears: 5 },
}

describe('POST /api/inquiries (public forms)', () => {
  it('saves a contact message without needing a login', async () => {
    const res = await t.api('POST', '/api/inquiries', { body: contact })
    assert.equal(res.status, 201)
    const saved = await Inquiry.findOne({ email: 'sara@test.com' })
    assert.equal(saved.type, 'contact')
    assert.equal(saved.status, 'new')
  })

  it('saves catering and chef forms with their extra details', async () => {
    assert.equal((await t.api('POST', '/api/inquiries', { body: catering })).status, 201)
    assert.equal((await t.api('POST', '/api/inquiries', { body: chef })).status, 201)
    const saved = await Inquiry.findOne({ type: 'catering' })
    assert.equal(saved.details.guests, 40)
  })

  it('requires the extra details for catering', async () => {
    const { details, ...withoutDetails } = catering
    assert.equal((await t.api('POST', '/api/inquiries', { body: withoutDetails })).status, 400)
    assert.equal((await t.api('POST', '/api/inquiries', { body: { ...catering, details: { eventType: 'picnic' } } })).status, 400)
  })

  it('validates the common fields with readable messages', async () => {
    const short = await t.api('POST', '/api/inquiries', { body: { ...contact, message: 'Hi' } })
    assert.equal(short.status, 400)
    assert.equal(short.body.error, 'Message must be at least 10 characters')
    assert.equal((await t.api('POST', '/api/inquiries', { body: { ...contact, email: 'nope' } })).status, 400)
    assert.equal((await t.api('POST', '/api/inquiries', { body: { ...contact, type: 'spam' } })).status, 400)
  })

  it('quietly ignores bots that fill in the hidden honeypot field', async () => {
    const before = await Inquiry.countDocuments()
    const res = await t.api('POST', '/api/inquiries', { body: { ...contact, website: 'http://spam.example' } })
    assert.equal(res.status, 201)                                  // the bot is told it worked...
    assert.equal(await Inquiry.countDocuments(), before)           // ...but nothing was saved
  })

  it('drops fields it does not know (a client cannot set the status)', async () => {
    await t.api('POST', '/api/inquiries', { body: { ...contact, email: 'x@test.com', status: 'read' } })
    assert.equal((await Inquiry.findOne({ email: 'x@test.com' })).status, 'new')
  })
})


describe('admin inbox', () => {
  it('is for admins only', async () => {
    assert.equal((await t.api('GET', '/api/admin/inquiries')).status, 401)
    assert.equal((await t.api('GET', '/api/admin/inquiries', { token: customer.token })).status, 403)
  })

  it('lists messages newest first and filters by type and status', async () => {
    const all = await t.api('GET', '/api/admin/inquiries', { token: admin.token })
    assert.equal(all.status, 200)
    assert.ok(all.body.total >= 3)

    const chefs = await t.api('GET', '/api/admin/inquiries?type=chef', { token: admin.token })
    assert.ok(chefs.body.inquiries.length >= 1 && chefs.body.inquiries.every((i) => i.type === 'chef'))

    const fresh = await t.api('GET', '/api/admin/inquiries?status=new', { token: admin.token })
    assert.ok(fresh.body.inquiries.every((i) => i.status === 'new'))
  })

  it('paginates', async () => {
    const page = await t.api('GET', '/api/admin/inquiries?limit=1&page=2', { token: admin.token })
    assert.equal(page.body.inquiries.length, 1)
    assert.equal(page.body.page, 2)
  })

  it('marks a message as read, and back to new', async () => {
    const one = await Inquiry.findOne({ email: 'sara@test.com' })
    const read = await t.api('PATCH', `/api/admin/inquiries/${one._id}`, { token: admin.token, body: { status: 'read' } })
    assert.equal(read.body.inquiry.status, 'read')
    assert.equal((await t.api('PATCH', `/api/admin/inquiries/${one._id}`, { token: admin.token, body: { status: 'new' } })).status, 200)
    assert.equal((await t.api('PATCH', `/api/admin/inquiries/${one._id}`, { token: admin.token, body: { status: 'maybe' } })).status, 400)
  })

  it('deletes a message', async () => {
    const one = await Inquiry.findOne({ type: 'chef' })
    assert.equal((await t.api('DELETE', `/api/admin/inquiries/${one._id}`, { token: admin.token })).status, 200)
    assert.equal((await t.api('DELETE', `/api/admin/inquiries/${one._id}`, { token: admin.token })).status, 404)
  })
})
