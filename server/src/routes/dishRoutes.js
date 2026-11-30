import express from 'express'
import { validate } from '../middleware/validate.js'
import { idParams } from '../validators/common.js'
import { publicDishQuery } from '../validators/dish.js'
import { listDishes, getDish } from '../controllers/dishController.js'

const router = express.Router()

router.get('/', validate({ query: publicDishQuery }), listDishes)
router.get('/:id', validate({ params: idParams }), getDish)

export default router
