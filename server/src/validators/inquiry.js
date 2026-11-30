import { z } from 'zod'
import { INQUIRY_TYPES, INQUIRY_STATUSES } from '../constants.js'
import { text, email, phone, pagination } from './common.js'

const base = {
  name: text('Name').min(2, 'Enter your name').max(60, 'Name is too long'),
  email,
  phone: phone.or(z.literal('')).optional(),
  message: text('Message').min(10, 'Message must be at least 10 characters').max(1000, 'Message is too long'),
  website: z.string().optional(),   // hidden "honeypot" field: humans never fill it in, bots do
}

const contact = z.object({ type: z.literal('contact'), ...base })

const catering = z.object({
  type: z.literal('catering'),
  ...base,
  details: z.object({
    eventType: z.enum(['corporate', 'planning', 'wedding'], { error: 'Choose an event type' }),
    eventDate: z.string().trim().max(20).optional(),
    guests: z.number().int().min(1, 'Guests must be at least 1').max(5000).optional(),
  }),
})

const chef = z.object({
  type: z.literal('chef'),
  ...base,
  details: z.object({
    position: z.string().trim().max(60).optional(),
    experienceYears: z.number().int().min(0).max(60).optional(),
  }),
})

export const createInquiryBody = z.discriminatedUnion('type', [contact, catering, chef], {
  error: `Type must be one of: ${INQUIRY_TYPES.join(', ')}`,
})

export const updateInquiryBody = z.object({
  status: z.enum(INQUIRY_STATUSES, { error: `Status must be one of: ${INQUIRY_STATUSES.join(', ')}` }),
})

export const adminInquiryQuery = z.object({
  type: z.enum(INQUIRY_TYPES).optional(),
  status: z.enum(INQUIRY_STATUSES).optional(),
  ...pagination,
})
