import Inquiry from '../models/Inquiry.js'
import { AppError } from '../utils/AppError.js'

// ── PUBLIC ──

export const createInquiry = async (req, res) => {
  const { website, type, name, email, phone, message, details } = req.valid.body

  // Honeypot: real visitors never see this field. If it is filled in, a bot sent the form.
  // We answer "success" so the bot learns nothing, but we save nothing.
  if (!website) {
    await Inquiry.create({ type, name, email, phone: phone || '', message, details: details || {} })
  }

  res.status(201).json({ message: 'Thank you! We have received your message and will get back to you soon.' })
}

// ── ADMIN ──

export const adminListInquiries = async (req, res) => {
  const { type, status, page, limit } = req.valid.query

  const filter = {}
  if (type) filter.type = type
  if (status) filter.status = status

  const [total, inquiries] = await Promise.all([
    Inquiry.countDocuments(filter),
    Inquiry.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ])

  res.json({ total, page, pages: Math.ceil(total / limit), inquiries })
}

export const updateInquiry = async (req, res) => {
  const inquiry = await Inquiry.findByIdAndUpdate(req.valid.params.id, req.valid.body, { returnDocument: 'after' })
  if (!inquiry) throw new AppError(404, 'Message not found')
  res.json({ inquiry })
}

export const deleteInquiry = async (req, res) => {
  const inquiry = await Inquiry.findByIdAndDelete(req.valid.params.id)
  if (!inquiry) throw new AppError(404, 'Message not found')
  res.json({ inquiry })
}
