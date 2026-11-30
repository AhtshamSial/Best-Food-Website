import rateLimit from 'express-rate-limit'

const limiter = ({ windowMs, limit, message }, enabled) =>
  enabled
    ? rateLimit({ windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: message } })
    : (req, res, next) => next()

const MINUTE = 60 * 1000

export const createLimiters = (enabled = true, overrides = {}) => ({
  api: limiter({ windowMs: 15 * MINUTE, limit: 300, message: 'Too many requests. Please slow down.' }, enabled),
  auth: limiter({ windowMs: 15 * MINUTE, limit: 20, message: 'Too many attempts. Please try again in a few minutes.' }, enabled),
  orders: limiter({ windowMs: 60 * MINUTE, limit: 30, message: 'You are placing orders too quickly. Please wait a moment.' }, enabled),
  inquiries: limiter(
    { windowMs: 60 * MINUTE, limit: overrides.inquiryLimit ?? 8, message: 'You have sent too many messages. Please try again later.' },
    enabled
  ),
})
