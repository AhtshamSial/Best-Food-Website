import Dish from '../models/Dish.js'
import { AppError } from '../utils/AppError.js'
import { escapeRegex } from '../utils/escapeRegex.js'

const SORTS = {
  name: { name: 1 },
  '-name': { name: -1 },
  price: { price: 1, _id: 1 },
  '-price': { price: -1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
}
const MENU_ORDER = { createdAt: 1, _id: 1 }   // the order the dishes were added in

const addSearch = (filter, search) => {
  if (!search) return
  const safe = escapeRegex(search)
  filter.$or = [
    { name: { $regex: safe, $options: 'i' } },
    { description: { $regex: safe, $options: 'i' } },
  ]
}

// ── PUBLIC ──

export const listDishes = async (req, res) => {
  const { category, search, featured, sort, limit } = req.valid.query

  const filter = { isAvailable: true }          // hidden dishes never reach customers
  if (category) filter.category = category
  if (featured !== undefined) filter.isFeatured = featured
  addSearch(filter, search)

  const dishes = await Dish.find(filter).sort(SORTS[sort] || MENU_ORDER).limit(limit)
  res.json({ count: dishes.length, dishes })
}

export const getDish = async (req, res) => {
  const dish = await Dish.findOne({ _id: req.valid.params.id, isAvailable: true })
  if (!dish) throw new AppError(404, 'Dish not found')
  res.json({ dish })
}

// ── ADMIN ──

export const adminListDishes = async (req, res) => {
  const { category, search, available } = req.valid.query

  const filter = {}
  if (category) filter.category = category
  if (available !== undefined) filter.isAvailable = available
  addSearch(filter, search)

  const dishes = await Dish.find(filter).sort(MENU_ORDER)
  res.json({ count: dishes.length, dishes })
}

export const createDish = async (req, res) => {
  const dish = await Dish.create(req.valid.body)
  res.status(201).json({ dish })
}

export const updateDish = async (req, res) => {
  const dish = await Dish.findByIdAndUpdate(req.valid.params.id, req.valid.body, {
    returnDocument: 'after',
    runValidators: true,
  })
  if (!dish) throw new AppError(404, 'Dish not found')
  res.json({ dish })
}

// Old orders keep their own copy of the dish name and price, so deleting is safe
export const deleteDish = async (req, res) => {
  const dish = await Dish.findByIdAndDelete(req.valid.params.id)
  if (!dish) throw new AppError(404, 'Dish not found')
  res.json({ dish })
}
