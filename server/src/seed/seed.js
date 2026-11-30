// Fills the database with starter data.
//
//   npm run seed         → adds the menu and the admin account (never touches existing dishes or orders)
//   npm run seed:demo    → also resets orders and messages to a set of realistic samples,
//                          and creates a demo customer (for showing the app to recruiters)
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { connectDB } from '../config/db.js'
import { calculateTotals } from '../config/pricing.js'
import Dish from '../models/Dish.js'
import User from '../models/User.js'
import Order from '../models/Order.js'
import Inquiry from '../models/Inquiry.js'
import { dishes } from './dishes.js'

export const DEMO_ADMIN = {
  name: 'Demo Admin',
  email: process.env.ADMIN_EMAIL || 'admin@bestfood.demo',
  password: process.env.ADMIN_PASSWORD || 'Admin@12345',
}
export const DEMO_CUSTOMER = { name: 'Demo Customer', email: 'customer@bestfood.demo', password: 'Customer@12345' }

const args = process.argv.slice(2)
const wantsDemo = args.includes('--demo')
const confirmed = args.includes('--yes')

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const FLOW = ['pending', 'preparing', 'out_for_delivery', 'delivered']

async function seedDishes() {
  // $setOnInsert: dishes that already exist (maybe edited by an admin) are left alone
  for (const dish of dishes) {
    await Dish.findOneAndUpdate({ name: dish.name }, { $setOnInsert: dish }, { upsert: true, setDefaultsOnInsert: true })
  }
  console.log(`Menu ready (${await Dish.countDocuments()} dishes)`)
}

async function ensureUser({ name, email, password }, role) {
  let user = await User.findOne({ email })
  if (!user) {
    user = await User.create({ name, email, role, password: await bcrypt.hash(password, 10) })
    console.log(`Created ${role}: ${email}`)
  } else {
    console.log(`${role} already exists: ${email}`)
  }
  return user
}

// builds an order that reached `status` some time ago, with a believable history
function buildOrder(customer, dishByName, lines, status, createdAt, number) {
  const items = lines.map(([name, quantity]) => {
    const d = dishByName[name]
    return { dish: d._id, name: d.name, image: d.image, price: d.price, quantity }
  })

  const steps = status === 'cancelled' ? ['pending', 'cancelled'] : FLOW.slice(0, FLOW.indexOf(status) + 1)

  return {
    orderNumber: `BF-${number}`,
    user: customer._id,
    items,
    ...calculateTotals(items),
    delivery: {
      name: customer.name,
      phone: '+92 300 0000000',
      address: 'House 12, Street 4, I-8/2, Islamabad',
      notes: number === 'D3E4F5' ? 'Please ring the bell twice' : '',
    },
    status,
    statusHistory: steps.map((s, i) => ({ status: s, at: new Date(createdAt.getTime() + i * 20 * MINUTE) })),
    createdAt,
  }
}

async function seedDemo() {
  if (env.nodeEnv === 'production' && !confirmed) {
    console.error('Refusing to reset orders in production. Add --yes if you really mean it.')
    process.exit(1)
  }

  const customer = await ensureUser(DEMO_CUSTOMER, 'customer')
  const all = await Dish.find()
  const dishByName = Object.fromEntries(all.map((d) => [d.name, d]))
  const now = Date.now()

  await Order.deleteMany({})
  await Inquiry.deleteMany({})

  const orders = [
    buildOrder(customer, dishByName, [['Delicious Pizza', 2], ['Red Berry Smoothie', 2]], 'delivered', new Date(now - 72 * HOUR), 'A1B2C3'),
    buildOrder(customer, dishByName, [['Chicken Broast', 1], ['Chocolate Mousse', 1]], 'delivered', new Date(now - 30 * HOUR), 'B2C3D4'),
    buildOrder(customer, dishByName, [['Creamy Pasta', 1]], 'cancelled', new Date(now - 26 * HOUR), 'C3D4E5'),
    buildOrder(customer, dishByName, [['Meat With Salad', 2], ['Salad', 1]], 'out_for_delivery', new Date(now - 50 * MINUTE), 'D3E4F5'),
    buildOrder(customer, dishByName, [['Pancake With Sliced Strawberry', 1], ['Red Berry Smoothie', 1]], 'preparing', new Date(now - 25 * MINUTE), 'E4F5A6'),
    buildOrder(customer, dishByName, [['Fried Rice With Poached Egg', 1]], 'pending', new Date(now - 4 * MINUTE), 'F5A6B7'),
  ]
  for (const order of orders) await Order.create(order)

  await Inquiry.create([
    {
      type: 'contact', name: 'Sample Visitor', email: 'visitor@example.com',
      message: 'Hello! Do you deliver to F-10 on weekends? Thank you.',
      createdAt: new Date(now - 5 * HOUR),
    },
    {
      type: 'catering', name: 'Sample Company', email: 'events@example.com', phone: '+92 300 0000001',
      message: 'We are planning a team lunch and would like a quote for about 40 people.',
      details: { eventType: 'corporate', eventDate: '2026-12-05', guests: 40 },
      createdAt: new Date(now - 20 * HOUR),
    },
    {
      type: 'chef', name: 'Sample Applicant', email: 'chef@example.com', phone: '+92 300 0000002',
      message: 'I have worked in busy restaurant kitchens and would love to join your team.',
      details: { position: 'Chef', experienceYears: 5 },
      status: 'read', createdAt: new Date(now - 48 * HOUR),
    },
  ])

  console.log(`Demo data ready (${orders.length} orders, 3 messages)`)
}

async function main() {
  if (!env.mongoUri) throw new Error('Missing environment variable: MONGO_URI')
  await connectDB(env.mongoUri)

  await seedDishes()
  await ensureUser(DEMO_ADMIN, 'admin')
  if (wantsDemo) await seedDemo()

  await mongoose.disconnect()
}

main().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
