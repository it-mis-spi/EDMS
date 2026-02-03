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
  historyDocuments
} from '../controllers/document.controller.js'

const router = Router()

const upload = multer({
  dest: 'uploads/documents',
  limits: { fileSize: 10 * 1024 * 1024 },
})

router.get('/', auth, listDocuments)
router.post('/', auth, upload.single('file'), uploadDocument)
router.get('/need-sign-count', auth, getNeedSignCount)
router.get('/count', auth, getDocumentCount)
router.get('/history', auth, historyDocuments)
router.get('/:id', auth, getDocumentById)

/* FILE (PDF) */
router.get('/:id/file', auth, getDocumentFile)
router.delete('/:id', auth, deleteDocument)


router.post('/:id/send', auth, sendDocument)

router.get('/actions/to-sign', auth, getDocumentsToSign)
router.get('/:id/download', auth, downloadDocument)




export default router
