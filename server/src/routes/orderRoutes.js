import express from 'express'
import { validate } from '../middleware/validate.js'
import { protect } from '../middleware/auth.js'
import { idParams } from '../validators/common.js'
import { createOrderBody } from '../validators/order.js'
import { createOrder, getMyOrders, getOrder, cancelOrder } from '../controllers/orderController.js'

const router = express.Router()

router.use(protect)   // every order route needs a login

router.post('/', validate({ body: createOrderBody }), createOrder)
router.get('/mine', getMyOrders)                                         // must come before /:id
router.get('/:id', validate({ params: idParams }), getOrder)
router.patch('/:id/cancel', validate({ params: idParams }), cancelOrder)

export default router
