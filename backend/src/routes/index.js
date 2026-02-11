import express from 'express'

import authRoutes from './auth.routes.js'
import documentRoutes from './document.routes.js'
import documentSignatureRoutes from './documentSignature.routes.js'
import usersRoutes from './users.routes.js'
import rolesRoutes from './roles.routes.js'
import divisionsRoutes from './divisions.routes.js'
import profileRoutes from './profile.routes.js' 

const router = express.Router()

router.use('/auth', authRoutes)
router.use('/documents', documentRoutes)
router.use('/signatures', documentSignatureRoutes)
router.use('/users', usersRoutes)
router.use('/roles', rolesRoutes)
router.use('/divisions', divisionsRoutes)
router.use('/profile', profileRoutes)

export default router
