import express from 'express'
import { getRoles, getDivisions } from '../controllers/master.controller.js'
import auth from '../middlewares/auth.middleware.js'

const router = express.Router()

router.get('/roles', auth, getRoles)
router.get('/divisions', auth, getDivisions)

export default router
