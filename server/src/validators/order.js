import { z } from 'zod'
import { MAX_ITEM_QUANTITY, ORDER_STATUSES } from '../constants.js'
import { text, objectId, phone, pagination } from './common.js'

// Note: there is deliberately NO price field. The server always uses the real dish prices.
export const createOrderBody = z.object({
  items: z
    .array(
      z.object({
        dish: objectId,
        quantity: z
          .number({ error: 'Quantity is required' })
          .int('Quantity must be a whole number')
          .min(1, 'Quantity must be at least 1')
          .max(MAX_ITEM_QUANTITY, `You can order at most ${MAX_ITEM_QUANTITY} of one dish`),
      }),
      { error: 'Your cart is empty' }
    )
    .min(1, 'Your cart is empty')
    .max(30, 'Too many different dishes in one order'),
  delivery: z.object({
    name: text('Name').min(2, 'Enter the name for the delivery').max(60),
    phone: phone,
    address: text('Address').min(8, 'Enter your full delivery address').max(200, 'Address is too long'),
    notes: z.string().trim().max(200, 'Notes are too long').optional(),
  }),
})

export const updateStatusBody = z.object({
  status: z.enum(ORDER_STATUSES, { error: `Status must be one of: ${ORDER_STATUSES.join(', ')}` }),
})

export const adminOrderQuery = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  ...pagination,
})
