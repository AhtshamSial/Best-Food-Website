import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculateTotals } from '../src/config/pricing.js'

const rules = { deliveryFee: 3, freeDeliveryOver: 50 }

test('an empty cart costs nothing, not even delivery', () => {
  assert.deepEqual(calculateTotals([], rules), { subtotal: 0, deliveryFee: 0, total: 0 })
})

test('adds the delivery fee below the free-delivery threshold', () => {
  assert.deepEqual(calculateTotals([{ price: 10, quantity: 2 }], rules), { subtotal: 20, deliveryFee: 3, total: 23 })
})

test('delivery is free at exactly the threshold and above it', () => {
  assert.equal(calculateTotals([{ price: 25, quantity: 2 }], rules).deliveryFee, 0)
  assert.equal(calculateTotals([{ price: 30, quantity: 2 }], rules).total, 60)
})

test('just below the threshold still pays for delivery', () => {
  assert.equal(calculateTotals([{ price: 49.99, quantity: 1 }], rules).deliveryFee, 3)
})

test('decimal prices add up without floating point errors', () => {
  // 0.1 + 0.2 is 0.30000000000000004 in JavaScript; in cents it is exact
  const totals = calculateTotals([{ price: 0.1, quantity: 1 }, { price: 0.2, quantity: 1 }], rules)
  assert.equal(totals.subtotal, 0.3)
  assert.equal(totals.total, 3.3)
})
