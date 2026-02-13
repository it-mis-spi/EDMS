// src/routes/index.js
import express from 'express'

import authRoutes from './auth.routes.js'
import documentRoutes from './document.routes.js'
import documentSignatureRoutes from './documentSignature.routes.js'
import usersRoutes from './users.routes.js'
import rolesRoutes from './roles.routes.js'
import divisionsRoutes from './divisions.routes.js'
import profileRoutes from './profile.routes.js'

// Tambahkan import controller untuk schemas
import * as schemaCtrl from '../controllers/schema.controller.js'   // ← ini yang baru

const router = express.Router()

// Route yang sudah ada
router.use('/auth', authRoutes)
router.use('/documents', documentRoutes)
router.use('/signatures', documentSignatureRoutes)
router.use('/users', usersRoutes)
router.use('/roles', rolesRoutes)
router.use('/divisions', divisionsRoutes)
router.use('/profile', profileRoutes)

// Tambahkan route khusus untuk schemas (langsung di root /api)
router.get('/schemas', schemaCtrl.getSchemas)
router.post('/schemas', schemaCtrl.createSchema)
router.put('/schemas/:id', schemaCtrl.updateSchema)
router.delete('/schemas/:id', schemaCtrl.deleteSchema)

// Jika ingin lebih rapi, bisa buat file terpisah nanti:
// router.use('/schemas', schemaRoutes)  ← opsional di masa depan

export default router