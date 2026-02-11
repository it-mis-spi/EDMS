import { Router } from 'express'
import auth from '../middlewares/auth.middleware.js'
import { upload } from '../middlewares/upload.middleware.js'
import {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  resetPassword        // <- TAMBAH
} from '../controllers/user.controller.js'
import { getDivisions, getRoles } from '../controllers/user.controller.js';

const router = Router()

router.get('/', auth, listUsers)
router.get('/:id', auth, getUserById)
router.post('/', auth, upload.single('sign'), createUser)
router.patch('/:id/reset-password', auth, resetPassword)
router.put('/:id', auth, updateUser)
router.delete('/:id', auth, deleteUser)
router.get('/divisions', getDivisions);
router.get('/roles', getRoles);


// ⭐ ENDPOINT RESET PASSWORD
router.put('/:id/reset-password', auth, resetPassword)

export default router
