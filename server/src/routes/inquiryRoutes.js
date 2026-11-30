import express from 'express'
import { validate } from '../middleware/validate.js'
import { createInquiryBody } from '../validators/inquiry.js'
import { createInquiry } from '../controllers/inquiryController.js'

const router = express.Router()

router.post('/', validate({ body: createInquiryBody }), createInquiry)

export default router
