import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { signToken } from '../middleware/auth.js'
import { AppError } from '../utils/AppError.js'

// Compared against when an email is unknown, so a login takes about the same time either way
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)

export const register = async (req, res) => {
  const { name, email, password } = req.valid.body

  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists')
  }

  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) })

  res.status(201).json({ token: signToken(user._id), user })
}

export const login = async (req, res) => {
  const { email, password } = req.valid.body

  const user = await User.findOne({ email }).select('+password')
  const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH)

  // same message for "no such email" and "wrong password"
  if (!user || !isMatch) throw new AppError(401, 'Invalid email or password')

  res.json({ token: signToken(user._id), user })
}

export const getMe = async (req, res) => {
  res.json({ user: req.user })
}

// Saved name, phone and address are used to pre-fill the checkout form
export const updateMe = async (req, res) => {
  Object.assign(req.user, req.valid.body)
  await req.user.save()
  res.json({ user: req.user })
}
