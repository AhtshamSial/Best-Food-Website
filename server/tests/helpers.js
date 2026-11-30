// Test environment: set BEFORE any app code is loaded
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123'
process.env.CLIENT_URL = 'http://localhost:5173'
delete process.env.DELIVERY_FEE
delete process.env.FREE_DELIVERY_OVER

import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const { createApp } = await import('../src/app.js')
const { signToken } = await import('../src/middleware/auth.js')
const { default: User } = await import('../src/models/User.js')
const { default: Dish } = await import('../src/models/Dish.js')
const { default: Order } = await import('../src/models/Order.js')
const { default: Inquiry } = await import('../src/models/Inquiry.js')

export { User, Dish, Order, Inquiry }

// Starts the app on a random port with its own empty test database.
export async function startTestServer(name, appOptions = { rateLimits: false }) {
  const base = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017'
  await mongoose.connect(`${base}/bestfood_test_${name}`)

  if (!mongoose.connection.name.includes('test')) {
    throw new Error('Refusing to run tests against a database that is not a test database')
  }
  await mongoose.connection.dropDatabase()
  await Promise.all([User, Dish, Order, Inquiry].map((model) => model.init()))   // builds the unique indexes

  const server = createApp(appOptions).listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const url = `http://127.0.0.1:${server.address().port}`

  async function api(method, path, { token, body, headers = {}, raw } = {}) {
    const res = await fetch(url + path, {
      method,
      headers: {
        ...(body !== undefined && !raw && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    })
    const text = await res.text()
    let json = null
    try { json = JSON.parse(text) } catch { /* not JSON */ }
    return { status: res.status, body: json, headers: res.headers }
  }

  async function close() {
    await new Promise((resolve) => server.close(resolve))
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  }

  return { api, close }
}

let counter = 0

export async function createUser({ role = 'customer', name = 'Test User', email, password = 'password123' } = {}) {
  counter += 1
  const user = await User.create({
    name,
    role,
    email: email || `user${counter}-${Date.now()}@test.com`,
    password: await bcrypt.hash(password, 4),   // low cost: tests run faster
  })
  return { user, token: signToken(user._id), password }
}

export async function createDish(overrides = {}) {
  counter += 1
  return Dish.create({
    name: `Test Dish ${counter}`,
    description: 'A test dish',
    price: 10,
    category: 'lunch',
    image: '/images/dishes/pizza.webp',
    ...overrides,
  })
}

export const validDelivery = {
  name: 'Ayesha Khan',
  phone: '+92 300 1234567',
  address: 'House 5, Street 9, I-8/3, Islamabad',
}

export async function placeOrder(api, token, items, delivery = validDelivery) {
  return api('POST', '/api/orders', { token, body: { items, delivery } })
}
