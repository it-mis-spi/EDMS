import { Router } from 'express'
import { upload } from '../middlewares/upload.middleware.js'
import auth from '../middlewares/auth.middleware.js'
import { 
        updateProfileInfo,
        updateSignatures,
        updateStamp,
        updatePassword
        } 
    from '../controllers/profile.controller.js'

const router = Router()

// 2. Update General Info (Name, Fullname, Division)
router.put('/', auth, updateProfileInfo)

// 3. Update Signatures (Upload File)
// Frontend mengirim field 'sign' dan 'sign2'
router.put('/signatures', auth, upload.fields([
    { name: 'sign', maxCount: 1 }, 
    { name: 'sign2', maxCount: 1 }
]), updateSignatures)

router.put('/stamp', auth, upload.single('stamp'), updateStamp)

// 4. Update Password
router.put('/password', auth, updatePassword)

export default router

