import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, createUser, createDish, placeOrder, Inquiry } from './helpers.js'

let t, admin, customer
before(async () => {
  t = await startTestServer('admin')
  admin = await createUser({ role: 'admin' })
  customer = await createUser()
})
after(async () => { await t.close() })

describe('GET /api/admin/stats', () => {
  it('is for admins only', async () => {
    assert.equal((await t.api('GET', '/api/admin/stats')).status, 401)
    assert.equal((await t.api('GET', '/api/admin/stats', { token: customer.token })).status, 403)
  })

  it('starts at zero', async () => {
    const res = await t.api('GET', '/api/admin/stats', { token: admin.token })
    assert.equal(res.status, 200)
    assert.equal(res.body.totalOrders, 0)
    assert.equal(res.body.revenue, 0)
  })

  it('counts orders by status and adds up revenue from delivered orders only', async () => {
    const dish = await createDish({ price: 30 })
    const items = [{ dish: String(dish._id), quantity: 1 }]   // 30 + 3 delivery = 33 each

    const a = (await placeOrder(t.api, customer.token, items)).body.order._id
    const b = (await placeOrder(t.api, customer.token, items)).body.order._id
    await placeOrder(t.api, customer.token, items)                                 // stays pending

    for (const status of ['preparing', 'out_for_delivery', 'delivered']) {
      await t.api('PATCH', `/api/admin/orders/${a}/status`, { token: admin.token, body: { status } })
    }
    await t.api('PATCH', `/api/admin/orders/${b}/status`, { token: admin.token, body: { status: 'cancelled' } })
    await Inquiry.create({ type: 'contact', name: 'Sara', email: 's@test.com', message: 'A message to read' })

    const { body } = await t.api('GET', '/api/admin/stats', { token: admin.token })
    assert.equal(body.totalOrders, 3)
    assert.equal(body.ordersToday, 3)
    assert.equal(body.byStatus.delivered, 1)
    assert.equal(body.byStatus.cancelled, 1)
    assert.equal(body.byStatus.pending, 1)
    assert.equal(body.revenue, 33)                  // only the delivered order counts
    assert.equal(body.dishes, 1)
    assert.equal(body.newInquiries, 1)
  })
})
