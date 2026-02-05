import express from 'express'
import authMiddleware from '../middlewares/auth.middleware.js'
import upload from '../middlewares/upload.middleware.js'
import {
  getMe,
  updateProfile,
  updateSignatures,
  updatePassword
} from '../controllers/auth.profile.controller.js'

const router = express.Router()

router.get('/me', authMiddleware, getMe)
router.put('/profile', authMiddleware, updateProfile)
router.put('/profile/signatures', authMiddleware, upload.fields([
  { name: 'sign', maxCount: 1 },
  { name: 'sign2', maxCount: 1 }
]), updateSignatures)
router.put('/profile/password', authMiddleware, updatePassword)

export default router
