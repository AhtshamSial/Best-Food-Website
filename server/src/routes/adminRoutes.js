import express from 'express'
import { validate } from '../middleware/validate.js'
import { protect, restrictTo } from '../middleware/auth.js'
import { idParams } from '../validators/common.js'
import { adminDishQuery, createDishBody, updateDishBody } from '../validators/dish.js'
import { adminOrderQuery, updateStatusBody } from '../validators/order.js'
import { adminInquiryQuery, updateInquiryBody } from '../validators/inquiry.js'
import { getStats } from '../controllers/adminController.js'
import { adminListDishes, createDish, updateDish, deleteDish } from '../controllers/dishController.js'
import { adminListOrders, updateOrderStatus } from '../controllers/orderController.js'
import { adminListInquiries, updateInquiry, deleteInquiry } from '../controllers/inquiryController.js'

const router = express.Router()

router.use(protect, restrictTo('admin'))   // nothing below is reachable without an admin login

router.get('/stats', getStats)

router.get('/dishes', validate({ query: adminDishQuery }), adminListDishes)
router.post('/dishes', validate({ body: createDishBody }), createDish)
router.put('/dishes/:id', validate({ params: idParams, body: updateDishBody }), updateDish)
router.delete('/dishes/:id', validate({ params: idParams }), deleteDish)

router.get('/orders', validate({ query: adminOrderQuery }), adminListOrders)
router.patch('/orders/:id/status', validate({ params: idParams, body: updateStatusBody }), updateOrderStatus)

router.get('/inquiries', validate({ query: adminInquiryQuery }), adminListInquiries)
router.patch('/inquiries/:id', validate({ params: idParams, body: updateInquiryBody }), updateInquiry)
router.delete('/inquiries/:id', validate({ params: idParams }), deleteInquiry)

export default router
