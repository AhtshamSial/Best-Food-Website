import { z } from 'zod'

// "Name is required" instead of zod's default "Invalid input: expected string, received undefined"
export const text = (label) => z.string({ error: `${label} is required` }).trim()

export const objectId = z
  .string({ error: 'Id is required' })
  .regex(/^[a-f\d]{24}$/i, 'Invalid id')

export const idParams = z.object({ id: objectId })

export const phone = z
  .string()
  .trim()
  .regex(/^[0-9+()\-\s]{7,20}$/, 'Enter a valid phone number')

export const email = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'))

// ?page=2&limit=10  (query values arrive as strings, so we coerce them)
export const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
}
