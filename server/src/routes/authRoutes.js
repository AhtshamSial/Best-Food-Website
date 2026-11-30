import express from 'express'
import { validate } from '../middleware/validate.js'
import { protect } from '../middleware/auth.js'
import { registerBody, loginBody, updateProfileBody } from '../validators/auth.js'
import { register, login, getMe, updateMe } from '../controllers/authController.js'

const router = express.Router()

router.post('/register', validate({ body: registerBody }), register)
router.post('/login', validate({ body: loginBody }), login)
router.get('/me', protect, getMe)
router.patch('/me', protect, validate({ body: updateProfileBody }), updateMe)

export default router
