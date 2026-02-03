import { Router } from 'express'
import multer from 'multer'
import auth from '../middlewares/auth.middleware.js'
import { signDocument,
         signBulkDocument
        } from '../controllers/documentSignature.controller.js'

const router = Router()

router.post('/:id/sign', auth, signDocument)
router.post('/:id/bulk-sign', auth, signBulkDocument)
export default router