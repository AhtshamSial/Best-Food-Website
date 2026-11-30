import { z } from 'zod'
import { CATEGORIES } from '../constants.js'
import { text } from './common.js'

// Only web addresses or our own /images/ files, so "javascript:..." can never be stored
const imageRef = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^https?:\/\//i.test(v) || v.startsWith('/images/'), 'Image must be a web address or a /images/ path')

const price = z
  .number({ error: 'Price is required' })
  .positive('Price must be greater than 0')
  .max(10000, 'Price is too high')
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Price can have at most 2 decimals')

const shape = {
  name: text('Name').min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  description: z.string().trim().max(300, 'Description is too long'),
  price,
  category: z.enum(CATEGORIES, { error: `Category must be one of: ${CATEGORIES.join(', ')}` }),
  image: imageRef,
  spotlightImage: imageRef.or(z.literal('')),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
}

// No zod defaults here on purpose: Mongoose fills in missing fields on create,
// and a partial update must never reset fields the admin did not touch.
export const createDishBody = z.object({
  name: shape.name,
  price: shape.price,
  category: shape.category,
  image: shape.image,
  description: shape.description.optional(),
  spotlightImage: shape.spotlightImage.optional(),
  isAvailable: shape.isAvailable.optional(),
  isFeatured: shape.isFeatured.optional(),
})

export const updateDishBody = z
  .object(shape)
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update')

const search = z.string().trim().max(60).optional()

export const publicDishQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  search,
  featured: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  sort: z.enum(['name', '-name', 'price', '-price', 'newest']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export const adminDishQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  search,
  available: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
})
