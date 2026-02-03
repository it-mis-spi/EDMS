import { Router } from 'express'
import auth from '../middlewares/auth.middleware.js'
import { 
  getDivisions, createDivision, updateDivision, deleteDivision 
} from '../controllers/divisions.controller.js'


const router = Router()

// DIVISIONS ROUTES
router.get('/', auth, getDivisions)
router.post('/', auth, createDivision)
router.put('/:id', auth, updateDivision)
router.delete('/:id', auth, deleteDivision)

export default router