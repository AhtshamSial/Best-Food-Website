import crypto from 'node:crypto'
import Dish from '../models/Dish.js'
import Order from '../models/Order.js'
import { calculateTotals } from '../config/pricing.js'
import { MAX_ITEM_QUANTITY, STATUS_TRANSITIONS } from '../constants.js'
import { AppError } from '../utils/AppError.js'

const newOrderNumber = () => `BF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`

const pushStatus = (status) => ({
  $set: { status },
  $push: { statusHistory: { status, at: new Date() } },
})

// ── CUSTOMER ──

export const createOrder = async (req, res) => {
  const { items, delivery } = req.valid.body

  // the same dish listed twice becomes one line
  const quantities = new Map()
  for (const { dish, quantity } of items) {
    const id = dish.toLowerCase()
    quantities.set(id, (quantities.get(id) || 0) + quantity)
  }
  for (const quantity of quantities.values()) {
    if (quantity > MAX_ITEM_QUANTITY) {
      throw new AppError(400, `You can order at most ${MAX_ITEM_QUANTITY} of one dish`)
    }
  }

  const dishes = await Dish.find({ _id: { $in: [...quantities.keys()] } })

  if (dishes.length !== quantities.size) {
    throw new AppError(400, 'Some dishes in your cart are no longer on the menu')
  }

  const unavailable = dishes.filter((d) => !d.isAvailable)
  if (unavailable.length > 0) {
    const names = unavailable.map((d) => d.name).join(', ')
    throw new AppError(409, `Sorry, ${names} ${unavailable.length > 1 ? 'are' : 'is'} currently unavailable`)
  }

  // prices come from the database, never from the browser
  const lines = dishes.map((d) => ({
    dish: d._id,
    name: d.name,
    image: d.image,
    price: d.price,
    quantity: quantities.get(String(d._id)),
  }))
  const totals = calculateTotals(lines)

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await Order.create({
        orderNumber: newOrderNumber(),
        user: req.user._id,
        items: lines,
        ...totals,
        delivery: { ...delivery, notes: delivery.notes || '' },
        statusHistory: [{ status: 'pending', at: new Date() }],
      })
      return res.status(201).json({ order })
    } catch (err) {
      if (err.code !== 11000) throw err   // only retry when the random order number was already taken
    }
  }
  throw new AppError(500, 'Could not create the order. Please try again')
}

export const getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50)
  res.json({ count: orders.length, orders })
}

export const getOrder = async (req, res) => {
  const order = await Order.findById(req.valid.params.id)
  const isOwner = order && String(order.user) === String(req.user._id)

  // someone else's order looks exactly like an order that does not exist
  if (!order || (!isOwner && req.user.role !== 'admin')) {
    throw new AppError(404, 'Order not found')
  }
  res.json({ order })
}

export const cancelOrder = async (req, res) => {
  const { id } = req.valid.params

  const order = await Order.findOne({ _id: id, user: req.user._id })
  if (!order) throw new AppError(404, 'Order not found')

  const tooLate = new AppError(409, 'This order can no longer be cancelled')
  if (order.status !== 'pending') throw tooLate

  // only changes the order if it is STILL pending at this exact moment
  const updated = await Order.findOneAndUpdate({ _id: id, status: 'pending' }, pushStatus('cancelled'), {
    returnDocument: 'after',
  })
  if (!updated) throw tooLate

  res.json({ order: updated })
}

// ── ADMIN ──

export const adminListOrders = async (req, res) => {
  const { status, page, limit } = req.valid.query
  const filter = status ? { status } : {}

  const [total, orders] = await Promise.all([
    Order.countDocuments(filter),
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email'),
  ])

  res.json({ total, page, pages: Math.ceil(total / limit), orders })
}

export const updateOrderStatus = async (req, res) => {
  const { id } = req.valid.params
  const { status } = req.valid.body

  const order = await Order.findById(id)
  if (!order) throw new AppError(404, 'Order not found')

  if (!STATUS_TRANSITIONS[order.status].includes(status)) {
    throw new AppError(409, `An order that is "${order.status}" cannot be changed to "${status}"`)
  }

  const updated = await Order.findOneAndUpdate({ _id: id, status: order.status }, pushStatus(status), {
    returnDocument: 'after',
  })
  if (!updated) throw new AppError(409, 'This order was just updated by someone else. Refresh and try again')

  res.json({ order: updated })
}
