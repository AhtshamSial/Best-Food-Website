import { z } from 'zod'
import { text, email, phone } from './common.js'

// Unknown fields (like "role") are dropped by zod, so nobody can register as an admin
export const registerBody = z.object({
  name: text('Name').min(2, 'Name must be at least 2 characters').max(60, 'Name is too long'),
  email,
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long'),   // bcrypt only uses the first 72 bytes
})

export const loginBody = z.object({
  email,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
})

export const updateProfileBody = z
  .object({
    name: text('Name').min(2, 'Name must be at least 2 characters').max(60),
    phone: phone.or(z.literal('')),
    address: z.string().trim().max(200, 'Address is too long'),
  })
  .partial()
