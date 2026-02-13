// src/middleware/upload.js
import multer from 'multer'
import path from 'path'
import fs from 'fs'

// Buat folder-folder yang diperlukan
const createUploadDirs = () => {
  const dirs = [
    'uploads/signatures',
    'uploads/stamp'
  ]
  
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
  })
}

createUploadDirs()

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Tentukan folder berdasarkan fieldname
    let uploadPath = 'uploads/signatures' // default
    
    if (file.fieldname === 'stamp') {
      uploadPath = 'uploads/stamp'
    } else if (file.fieldname === 'sign' || file.fieldname === 'sign2') {
      uploadPath = 'uploads/signatures'
    }
    
    cb(null, uploadPath)
  },
  filename: function (req, file, cb) {
    // Penamaan file: fieldname-timestamp-random.ext
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const fileFilter = (req, file, cb) => {
  // Validasi hanya terima gambar PNG, JPG, JPEG
  const allowedMimes = ['image/png', 'image/jpg', 'image/jpeg']
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Only PNG, JPG, and JPEG images are allowed'), false)
  }
}

export const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { 
    fileSize: 3 * 1024 * 1024 // Limit 3MB (sesuai requirement)
  }
})