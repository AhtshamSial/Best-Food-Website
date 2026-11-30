import Dish from '../models/Dish.js'
import Order from '../models/Order.js'
import Inquiry from '../models/Inquiry.js'
import { ORDER_STATUSES } from '../constants.js'

// Numbers for the top of the admin dashboard
export const getStats = async (req, res) => {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)

  const [ordersToday, totalOrders, dishes, newInquiries, revenue, ...perStatus] = await Promise.all([
    Order.countDocuments({ createdAt: { $gte: startOfToday } }),
    Order.countDocuments(),
    Dish.countDocuments(),
    Inquiry.countDocuments({ status: 'new' }),
    Order.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    ...ORDER_STATUSES.map((status) => Order.countDocuments({ status })),
  ])

  res.json({
    ordersToday,
    totalOrders,
    dishes,
    newInquiries,
    revenue: revenue[0]?.total || 0,   // money from delivered orders only
    byStatus: Object.fromEntries(ORDER_STATUSES.map((status, i) => [status, perStatus[i]])),
  })
}
