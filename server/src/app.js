import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import { pricing } from './config/pricing.js'
import { CATEGORIES, ORDER_STATUSES, INQUIRY_TYPES } from './constants.js'
import { createLimiters } from './middleware/rateLimit.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/authRoutes.js'
import dishRoutes from './routes/dishRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import inquiryRoutes from './routes/inquiryRoutes.js'
import adminRoutes from './routes/adminRoutes.js'

// Builds the Express app. It does not connect to the database or open a port,
// which is what lets the tests start it on their own.
export function createApp({ rateLimits = true, inquiryLimit } = {}) {
  const app = express()
  const limiters = createLimiters(rateLimits, { inquiryLimit })

  app.set('trust proxy', 1)   // Render sits behind a proxy; this makes rate limits use the real visitor IP

  // ── security + parsing ──
  app.use(helmet())
  app.use(
    cors({
      // only the frontend addresses listed in CLIENT_URL may call the API from a browser
      origin: (origin, callback) => callback(null, !origin || env.clientUrls.includes(origin)),
    })
  )
  app.use(express.json({ limit: '10kb' }))

  if (env.nodeEnv !== 'test') {
    app.use((req, res, next) => {
      const start = Date.now()
      res.on('finish', () => console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`))
      next()
    })
  }

  // ── public info ──
  app.get('/', (req, res) => res.json({ status: 'ok', message: 'Best-Food API is running' }))
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  app.get('/api/config', (req, res) =>
    res.json({ ...pricing, categories: CATEGORIES, orderStatuses: ORDER_STATUSES, inquiryTypes: INQUIRY_TYPES })
  )

  // ── rate limits (stricter on the routes that attackers like) ──
  app.use('/api', limiters.api)
  app.use('/api/auth/login', limiters.auth)
  app.use('/api/auth/register', limiters.auth)
  app.post('/api/orders', limiters.orders)
  app.post('/api/inquiries', limiters.inquiries)

  // ── routes ──
  app.use('/api/auth', authRoutes)
  app.use('/api/dishes', dishRoutes)
  app.use('/api/orders', orderRoutes)
  app.use('/api/inquiries', inquiryRoutes)
  app.use('/api/admin', adminRoutes)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
