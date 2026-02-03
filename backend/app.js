import express from 'express'
import cors from 'cors'
import routes from './src/routes/index.js'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()

app.use(cors())
app.use(express.json())

/* ===============================
 * STATIC FILES (WAJIB DI ATAS)
 * =============================== */
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'))
)

/* ===============================
 * API ROUTES
 * =============================== */
app.use('/api', routes)

export default app
