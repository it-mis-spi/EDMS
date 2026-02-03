import { Router } from 'express'
import auth from '../middlewares/auth.middleware.js'
import { 
  getRoles, createRole, updateRole, deleteRole 
} from '../controllers/roles.controller.js'


const router = Router()

// ROLES ROUTES
router.get('/', auth, getRoles)
router.post('/', auth, createRole)
router.put('/:id', auth, updateRole)
router.delete('/:id', auth, deleteRole)

export default router