import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, createUser, createDish, Dish } from './helpers.js'

let t, admin, customer
before(async () => {
  t = await startTestServer('dishes')
  admin = await createUser({ role: 'admin' })
  customer = await createUser()

  await createDish({ name: 'Delicious Pizza', category: 'lunch', price: 20, isFeatured: true })
  await createDish({ name: 'Pasta Alfredo', category: 'dinner', price: 18 })
  await createDish({ name: 'Red Berry Smoothie', category: 'drinks', price: 10 })
  await createDish({ name: 'Secret Special', category: 'dinner', price: 99, isAvailable: false })
})
after(async () => { await t.close() })

const names = (res) => res.body.dishes.map((d) => d.name)

describe('GET /api/dishes (public)', () => {
  it('lists available dishes and hides unavailable ones', async () => {
    const res = await t.api('GET', '/api/dishes')
    assert.equal(res.status, 200)
    assert.equal(res.body.count, 3)
    assert.ok(!names(res).includes('Secret Special'))
  })

  it('filters by category', async () => {
    assert.deepEqual(names(await t.api('GET', '/api/dishes?category=drinks')), ['Red Berry Smoothie'])
  })

  it('searches by name, ignoring case and partial words', async () => {
    assert.deepEqual(names(await t.api('GET', '/api/dishes?search=PIZ')), ['Delicious Pizza'])
  })

  it('treats special characters in the search as plain text (no crash)', async () => {
    const res = await t.api('GET', '/api/dishes?search=' + encodeURIComponent('(.*['))
    assert.equal(res.status, 200)
    assert.equal(res.body.count, 0)
  })

  it('filters featured dishes', async () => {
    assert.deepEqual(names(await t.api('GET', '/api/dishes?featured=true')), ['Delicious Pizza'])
  })

  it('sorts by price in both directions', async () => {
    assert.deepEqual(names(await t.api('GET', '/api/dishes?sort=price')), ['Red Berry Smoothie', 'Pasta Alfredo', 'Delicious Pizza'])
    assert.deepEqual(names(await t.api('GET', '/api/dishes?sort=-price')), ['Delicious Pizza', 'Pasta Alfredo', 'Red Berry Smoothie'])
  })

  it('respects the limit', async () => {
    assert.equal((await t.api('GET', '/api/dishes?limit=2')).body.count, 2)
  })

  it('rejects unknown categories and sort values', async () => {
    assert.equal((await t.api('GET', '/api/dishes?category=pizza')).status, 400)
    assert.equal((await t.api('GET', '/api/dishes?sort=hacker')).status, 400)
  })

  it('does not let a query operator change the search', async () => {
    const res = await t.api('GET', '/api/dishes?category[$ne]=lunch')
    assert.ok([200, 400].includes(res.status))
    if (res.status === 200) assert.equal(res.body.count, 3)   // the operator was ignored, not applied
  })
})

describe('GET /api/dishes/:id', () => {
  it('returns one dish', async () => {
    const dish = await Dish.findOne({ name: 'Pasta Alfredo' })
    const res = await t.api('GET', `/api/dishes/${dish._id}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.dish.price, 18)
  })

  it('hides unavailable dishes, unknown ids and bad ids', async () => {
    const hidden = await Dish.findOne({ name: 'Secret Special' })
    assert.equal((await t.api('GET', `/api/dishes/${hidden._id}`)).status, 404)
    assert.equal((await t.api('GET', '/api/dishes/64b7f0c2a1b2c3d4e5f60718')).status, 404)
    assert.equal((await t.api('GET', '/api/dishes/not-an-id')).status, 400)
  })
})

describe('admin dish management', () => {
  const newDish = { name: 'Grilled Fish', price: 22.5, category: 'dinner', image: '/images/dishes/pizza.webp' }

  it('needs a login, and an admin account', async () => {
    assert.equal((await t.api('POST', '/api/admin/dishes', { body: newDish })).status, 401)
    assert.equal((await t.api('POST', '/api/admin/dishes', { token: customer.token, body: newDish })).status, 403)
    assert.equal((await t.api('GET', '/api/admin/dishes', { token: customer.token })).status, 403)
  })

  it('creates a dish with sensible defaults', async () => {
    const res = await t.api('POST', '/api/admin/dishes', { token: admin.token, body: newDish })
    assert.equal(res.status, 201)
    assert.equal(res.body.dish.isAvailable, true)
    assert.equal(res.body.dish.isFeatured, false)
    assert.equal(res.body.dish.price, 22.5)
  })

  it('rejects a duplicate name', async () => {
    const res = await t.api('POST', '/api/admin/dishes', { token: admin.token, body: newDish })
    assert.equal(res.status, 409)
  })

  it('validates every field', async () => {
    const post = (body) => t.api('POST', '/api/admin/dishes', { token: admin.token, body })
    assert.equal((await post({})).status, 400)
    assert.equal((await post({ ...newDish, name: 'Zero', price: 0 })).status, 400)
    assert.equal((await post({ ...newDish, name: 'Odd', price: 10.999 })).status, 400)
    assert.equal((await post({ ...newDish, name: 'Cat', category: 'pizza' })).status, 400)
    assert.equal((await post({ ...newDish, name: 'Pics', image: 'javascript:alert(1)' })).status, 400)
    assert.equal((await post({ ...newDish, name: 'Ok', image: 'https://example.com/a.jpg' })).status, 201)
  })

  it('updates only the fields that were sent', async () => {
    const dish = await Dish.findOne({ name: 'Pasta Alfredo' })
    const res = await t.api('PUT', `/api/admin/dishes/${dish._id}`, { token: admin.token, body: { price: 19 } })
    assert.equal(res.status, 200)
    assert.equal(res.body.dish.price, 19)
    assert.equal(res.body.dish.description, 'A test dish')   // untouched
    assert.equal(res.body.dish.isAvailable, true)            // untouched
  })

  it('rejects an empty update and an unknown dish', async () => {
    const dish = await Dish.findOne({ name: 'Pasta Alfredo' })
    assert.equal((await t.api('PUT', `/api/admin/dishes/${dish._id}`, { token: admin.token, body: {} })).status, 400)
    assert.equal((await t.api('PUT', '/api/admin/dishes/64b7f0c2a1b2c3d4e5f60718', { token: admin.token, body: { price: 5 } })).status, 404)
  })

  it('hides a dish from customers but keeps it for the admin', async () => {
    const dish = await Dish.findOne({ name: 'Red Berry Smoothie' })
    await t.api('PUT', `/api/admin/dishes/${dish._id}`, { token: admin.token, body: { isAvailable: false } })

    assert.ok(!names(await t.api('GET', '/api/dishes')).includes('Red Berry Smoothie'))
    const adminList = await t.api('GET', '/api/admin/dishes?available=false', { token: admin.token })
    assert.ok(names(adminList).includes('Red Berry Smoothie'))
  })

  it('deletes a dish', async () => {
    const dish = await Dish.findOne({ name: 'Grilled Fish' })
    assert.equal((await t.api('DELETE', `/api/admin/dishes/${dish._id}`, { token: admin.token })).status, 200)
    assert.equal((await t.api('DELETE', `/api/admin/dishes/${dish._id}`, { token: admin.token })).status, 404)
  })
})
