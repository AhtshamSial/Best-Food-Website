import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, createUser, createDish, placeOrder, validDelivery, Dish, Order } from './helpers.js'

let t, alice, bob, admin, pizza, salad, hidden
before(async () => {
  t = await startTestServer('orders')
  alice = await createUser({ name: 'Alice' })
  bob = await createUser({ name: 'Bob' })
  admin = await createUser({ role: 'admin' })
  pizza = await createDish({ name: 'Pizza', price: 12 })
  salad = await createDish({ name: 'Salad', price: 8 })
  hidden = await createDish({ name: 'Off Menu', price: 5, isAvailable: false })
})
after(async () => { await t.close() })

const item = (dish, quantity = 1) => ({ dish: String(dish._id), quantity })

describe('POST /api/orders', () => {
  it('needs a login', async () => {
    const res = await t.api('POST', '/api/orders', { body: { items: [item(pizza)], delivery: validDelivery } })
    assert.equal(res.status, 401)
  })

  it('creates an order and calculates the totals itself', async () => {
    const res = await placeOrder(t.api, alice.token, [item(pizza), item(salad)])   // 12 + 8 = 20, +3 delivery
    assert.equal(res.status, 201)
    const { order } = res.body
    assert.match(order.orderNumber, /^BF-[0-9A-F]{6}$/)
    assert.equal(order.subtotal, 20)
    assert.equal(order.deliveryFee, 3)
    assert.equal(order.total, 23)
    assert.equal(order.status, 'pending')
    assert.equal(order.paymentMethod, 'cod')
    assert.equal(order.statusHistory[0].status, 'pending')
    assert.equal(order.items.length, 2)
  })

  it('gives free delivery from the threshold up', async () => {
    const res = await placeOrder(t.api, alice.token, [item(pizza, 5)])   // 60
    assert.equal(res.body.order.deliveryFee, 0)
    assert.equal(res.body.order.total, 60)
  })

  it('IGNORES a price sent by the browser', async () => {
    const res = await t.api('POST', '/api/orders', {
      token: alice.token,
      body: { items: [{ dish: String(pizza._id), quantity: 1, price: 0.01 }], delivery: validDelivery, total: 0 },
    })
    assert.equal(res.status, 201)
    assert.equal(res.body.order.items[0].price, 12)
    assert.equal(res.body.order.total, 15)
  })

  it('merges the same dish listed twice', async () => {
    const res = await placeOrder(t.api, alice.token, [item(salad, 2), item(salad, 3)])
    assert.equal(res.status, 201)
    assert.equal(res.body.order.items.length, 1)
    assert.equal(res.body.order.items[0].quantity, 5)
  })

  it('rejects more than 20 of one dish, even when split across lines', async () => {
    const res = await placeOrder(t.api, alice.token, [item(salad, 15), item(salad, 10)])
    assert.equal(res.status, 400)
  })

  it('refuses unavailable dishes by name', async () => {
    const res = await placeOrder(t.api, alice.token, [item(pizza), item(hidden)])
    assert.equal(res.status, 409)
    assert.match(res.body.error, /Off Menu/)
  })

  it('refuses dishes that do not exist', async () => {
    const res = await placeOrder(t.api, alice.token, [{ dish: '64b7f0c2a1b2c3d4e5f60718', quantity: 1 }])
    assert.equal(res.status, 400)
  })

  it('validates the cart and delivery details', async () => {
    const empty = await placeOrder(t.api, alice.token, [])
    assert.equal(empty.status, 400)
    assert.equal(empty.body.error, 'Your cart is empty')

    assert.equal((await placeOrder(t.api, alice.token, [item(pizza, 0)])).status, 400)
    assert.equal((await placeOrder(t.api, alice.token, [item(pizza, 1.5)])).status, 400)
    assert.equal((await placeOrder(t.api, alice.token, [item(pizza)], { ...validDelivery, phone: 'abc' })).status, 400)
    assert.equal((await placeOrder(t.api, alice.token, [item(pizza)], { ...validDelivery, address: 'x' })).status, 400)
  })

  it('keeps a copy of the dish, so later menu changes never alter old orders', async () => {
    const res = await placeOrder(t.api, alice.token, [item(salad)])
    const id = res.body.order._id

    await Dish.updateOne({ _id: salad._id }, { price: 99, name: 'Renamed' })
    const after = await t.api('GET', `/api/orders/${id}`, { token: alice.token })
    assert.equal(after.body.order.items[0].price, 8)
    assert.equal(after.body.order.items[0].name, 'Salad')
    await Dish.updateOne({ _id: salad._id }, { price: 8, name: 'Salad' })
  })
})

describe('reading orders', () => {
  let aliceOrderId
  before(async () => {
    aliceOrderId = (await placeOrder(t.api, alice.token, [item(pizza)])).body.order._id
    await placeOrder(t.api, bob.token, [item(salad)])
  })

  it('lists only my own orders, newest first', async () => {
    const res = await t.api('GET', '/api/orders/mine', { token: bob.token })
    assert.equal(res.status, 200)
    assert.ok(res.body.orders.every((o) => String(o.user) === String(bob.user._id)))

    const mine = await t.api('GET', '/api/orders/mine', { token: alice.token })
    const dates = mine.body.orders.map((o) => new Date(o.createdAt).getTime())
    assert.deepEqual(dates, [...dates].sort((a, b) => b - a))
  })

  it('lets the owner and an admin open an order', async () => {
    assert.equal((await t.api('GET', `/api/orders/${aliceOrderId}`, { token: alice.token })).status, 200)
    assert.equal((await t.api('GET', `/api/orders/${aliceOrderId}`, { token: admin.token })).status, 200)
  })

  it("makes someone else's order look like it does not exist", async () => {
    assert.equal((await t.api('GET', `/api/orders/${aliceOrderId}`, { token: bob.token })).status, 404)
  })

  it('validates the id', async () => {
    assert.equal((await t.api('GET', '/api/orders/nope', { token: alice.token })).status, 400)
  })
})

describe('cancelling an order', () => {
  it('lets the owner cancel while it is still pending', async () => {
    const id = (await placeOrder(t.api, alice.token, [item(pizza)])).body.order._id
    const res = await t.api('PATCH', `/api/orders/${id}/cancel`, { token: alice.token })
    assert.equal(res.status, 200)
    assert.equal(res.body.order.status, 'cancelled')
    assert.deepEqual(res.body.order.statusHistory.map((s) => s.status), ['pending', 'cancelled'])
  })

  it('refuses a second cancel', async () => {
    const id = (await placeOrder(t.api, alice.token, [item(pizza)])).body.order._id
    await t.api('PATCH', `/api/orders/${id}/cancel`, { token: alice.token })
    assert.equal((await t.api('PATCH', `/api/orders/${id}/cancel`, { token: alice.token })).status, 409)
  })

  it("will not cancel someone else's order", async () => {
    const id = (await placeOrder(t.api, alice.token, [item(pizza)])).body.order._id
    assert.equal((await t.api('PATCH', `/api/orders/${id}/cancel`, { token: bob.token })).status, 404)
    assert.equal((await Order.findById(id)).status, 'pending')
  })

  it('is too late once the kitchen has started', async () => {
    const id = (await placeOrder(t.api, alice.token, [item(pizza)])).body.order._id
    await t.api('PATCH', `/api/admin/orders/${id}/status`, { token: admin.token, body: { status: 'preparing' } })
    assert.equal((await t.api('PATCH', `/api/orders/${id}/cancel`, { token: alice.token })).status, 409)
  })
})

describe('admin order management', () => {
  let id
  before(async () => { id = (await placeOrder(t.api, alice.token, [item(pizza)])).body.order._id })
  const setStatus = (token, status, orderId = id) =>
    t.api('PATCH', `/api/admin/orders/${orderId}/status`, { token, body: { status } })

  it('is for admins only', async () => {
    assert.equal((await t.api('GET', '/api/admin/orders')).status, 401)
    assert.equal((await t.api('GET', '/api/admin/orders', { token: alice.token })).status, 403)
    assert.equal((await setStatus(alice.token, 'preparing')).status, 403)
  })

  it('lists orders with the customer name, filtered and paginated', async () => {
    const all = await t.api('GET', '/api/admin/orders?limit=2', { token: admin.token })
    assert.equal(all.status, 200)
    assert.equal(all.body.orders.length, 2)
    assert.ok(all.body.pages >= 2)
    assert.ok(all.body.orders[0].user.name)

    const pending = await t.api('GET', '/api/admin/orders?status=pending&limit=50', { token: admin.token })
    assert.ok(pending.body.orders.every((o) => o.status === 'pending'))
    assert.equal((await t.api('GET', '/api/admin/orders?status=weird', { token: admin.token })).status, 400)
  })

  it('moves an order forward step by step and records the history', async () => {
    for (const status of ['preparing', 'out_for_delivery', 'delivered']) {
      const res = await setStatus(admin.token, status)
      assert.equal(res.status, 200)
      assert.equal(res.body.order.status, status)
    }
    const order = await Order.findById(id)
    assert.deepEqual(order.statusHistory.map((s) => s.status), ['pending', 'preparing', 'out_for_delivery', 'delivered'])
  })

  it('does not allow skipping a step or going backwards', async () => {
    const fresh = (await placeOrder(t.api, alice.token, [item(pizza)])).body.order._id
    assert.equal((await setStatus(admin.token, 'delivered', fresh)).status, 409)          // skip
    assert.equal((await setStatus(admin.token, 'preparing', id)).status, 409)             // delivered → preparing
  })

  it('treats delivered and cancelled orders as final', async () => {
    const cancelled = (await placeOrder(t.api, alice.token, [item(pizza)])).body.order._id
    await setStatus(admin.token, 'cancelled', cancelled)
    assert.equal((await setStatus(admin.token, 'preparing', cancelled)).status, 409)
  })

  it('validates the status and the order id', async () => {
    assert.equal((await setStatus(admin.token, 'teleported')).status, 400)
    assert.equal((await setStatus(admin.token, 'preparing', '64b7f0c2a1b2c3d4e5f60718')).status, 404)
  })
})
