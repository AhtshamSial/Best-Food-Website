import { AppError } from '../utils/AppError.js'
import { env } from '../config/env.js'

export const notFound = (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` })
}

// Every error ends up here and leaves the API in the same shape: { error, details? }
export const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, ...(err.details && { details: err.details }) })
  }

  // Mongoose: a schema rule was broken
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }))
    return res.status(400).json({ error: details[0].message, details })
  }

  // Mongoose: a malformed id
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid id' })
  }

  // MongoDB: a unique value already exists
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value'
    return res.status(409).json({ error: `That ${field} is already in use` })
  }

  // body-parser: broken or oversized JSON
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' })
  }

  if (env.nodeEnv !== 'test') console.error(err)
  res.status(500).json({ error: 'Something went wrong on our side' })
}
