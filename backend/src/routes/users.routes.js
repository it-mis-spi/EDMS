import { Router } from 'express'
import auth from '../middlewares/auth.middleware.js'
import { upload } from '../middlewares/upload.middleware.js'
import {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} from '../controllers/user.controller.js'

const router = Router()

router.get('/', auth, listUsers)
router.get('/:id', auth, getUserById)
router.post('/', auth, upload.single('sign'), createUser)
router.put('/:id', auth, updateUser)
router.delete('/:id', auth, deleteUser)


export default router
