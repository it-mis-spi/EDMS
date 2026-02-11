import { Router } from 'express'
import multer from 'multer'
import auth from '../middlewares/auth.middleware.js'
import {
  listDocuments,
  uploadDocument,
  getNeedSignCount,
  getDocumentCount,
  getDocumentById,
  getDocumentFile,
  deleteDocument,
  sendDocument,
  getDocumentsToSign,
  downloadDocument,
  historyDocuments,
  getDraftDocuments
} from '../controllers/document.controller.js'

const router = Router()

const upload = multer({
  dest: 'uploads/documents',
  limits: { fileSize: 10 * 1024 * 1024 },
})

/* =========================================================
   STATIC ROUTES (HARUS DI ATAS SEBELUM :id)
   ========================================================= */

router.get('/', auth, listDocuments)
router.get('/draft', auth, getDraftDocuments)
router.get('/count', auth, getDocumentCount)
router.get('/need-sign-count', auth, getNeedSignCount)
router.get('/history', auth, historyDocuments)
router.get('/actions/to-sign', auth, getDocumentsToSign)

/* =========================================================
   ACTION ROUTES
   ========================================================= */

router.post('/', auth, upload.single('file'), uploadDocument)
router.post('/:id/send', auth, sendDocument)

/* =========================================================
   FILE ROUTES
   ========================================================= */

router.get('/:id/download', auth, downloadDocument)
router.get('/:id/file', auth, getDocumentFile)

/* =========================================================
   PARAM ROUTES (PALING BAWAH)
   ========================================================= */

router.get('/:id', auth, getDocumentById)
router.delete('/:id', auth, deleteDocument)

export default router
