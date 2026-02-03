// src/middleware/upload.js
import multer from 'multer'
import path from 'path'
import fs from 'fs'

// Pastikan folder uploads ada
const uploadDir = 'uploads/signatures'
if (!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir) // Folder penyimpanan
  },
  filename: function (req, file, cb) {
    // Penamaan file: timestamp-originalName
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + path.extname(file.originalname))
  }
})

const fileFilter = (req, file, cb) => {
  // Validasi hanya terima gambar
  if (file.mimetype.startsWith('image/')) {
    cb(null, true)
  } else {
    cb(new Error('Only images are allowed'), false)
  }
}

export const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 } // Limit 2MB
})