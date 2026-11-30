import { MAX_ITEM_QUANTITY } from '../constants.js'

const number = (value, fallback) => (value === undefined || value === '' ? fallback : Number(value))

// Delivery rules live here, in one place. The client reads them from GET /api/config.
export const pricing = {
  currency: process.env.CURRENCY_SYMBOL || '$',
  deliveryFee: number(process.env.DELIVERY_FEE, 3),
  freeDeliveryOver: number(process.env.FREE_DELIVERY_OVER, 50),
  maxItemQuantity: MAX_ITEM_QUANTITY,
}

const toCents = (amount) => Math.round(amount * 100)

// Money is added up in cents so we never get results like 0.1 + 0.2 = 0.30000000000000004
export function calculateTotals(lines, rules = pricing) {
  const subtotalCents = lines.reduce((sum, line) => sum + toCents(line.price) * line.quantity, 0)
  const qualifiesForFreeDelivery = subtotalCents >= toCents(rules.freeDeliveryOver)
  const deliveryCents = subtotalCents === 0 || qualifiesForFreeDelivery ? 0 : toCents(rules.deliveryFee)

  return {
    subtotal: subtotalCents / 100,
    deliveryFee: deliveryCents / 100,
    total: (subtotalCents + deliveryCents) / 100,
  }
}
