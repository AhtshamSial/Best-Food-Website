import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

export const signToken = (userId) =>
  jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn })

// Lets the request through only if it carries a valid token. Sets req.user.
export const protect = async (req, res, next) => {
  const header = req.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'Please log in to continue')
  }

  let user
  try {
    const decoded = jwt.verify(header.split(' ')[1], env.jwtSecret)
    user = await User.findById(decoded.id)
  } catch {
    throw new AppError(401, 'Your session has expired. Please log in again')
  }

  if (!user) throw new AppError(401, 'This account no longer exists')

  req.user = user   // the role is read from the database, so removing an admin takes effect immediately
  next()
}

// Use after protect: restrictTo('admin')
export const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new AppError(403, 'You do not have permission to do this')
  }
  next()
}
