/* ===============================
 * Environment
 * =============================== */
import dotenv from 'dotenv'
import "./src/config/env.js";

const envFile =
  process.env.NODE_ENV === 'production'
    ? '.env.production'
    : '.env.development'

dotenv.config({ path: envFile })

console.log(`Loaded env: ${envFile}`)


/* ===============================
 * Core
 * =============================== */
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import path from 'path'
import { fileURLToPath } from 'url'

/* ===============================
 * App Modules
 * =============================== */
import routes from './src/routes/index.js'
import db from './src/config/db.js'

/* ===============================
 * Setup __dirname (ESM)
 * =============================== */
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/* ===============================
 * App Init
 * =============================== */
const app = express()
const PORT = process.env.PORT || 4000
/* ===============================
 * Disable HTTP Cache (WAJIB untuk API ber-auth)
 * =============================== */
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('Expires', '0')
  next()
})





/* ===============================
 * CORS
 * =============================== */
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : []

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      if (allowedOrigins.length === 0) return callback(null, true)
      if (allowedOrigins.includes(origin)) return callback(null, true)
      return callback(new Error(`CORS blocked: ${origin}`))
    },
    credentials: true,
  })
)

/* ===============================
 * Security
 * =============================== */
app.use(
  helmet({
    hsts: false,
    crossOriginOpenerPolicy: false,
    originAgentCluster: false,
    contentSecurityPolicy: false,
    frameguard: false,
    crossOriginResourcePolicy: false,
    
  })
);

/* ===============================
 * Core Middlewares
 * =============================== */
app.use(morgan('dev'))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
/* ===============================
 * Serve Uploaded Files (WAJIB)
 * =============================== */
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'))
)


/* ===============================
 * Health Check
 * =============================== */
app.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1')
    res.json({ status: 'ok', database: 'connected' })
  } catch {
    res.status(500).json({ status: 'error', database: 'disconnected' })
  }
})

/* ===============================
 * API Routes
 * =============================== */
app.use('/api', routes)

/* ===============================
 * Serve Frontend (Optional)
 * =============================== */
if (process.env.SERVE_FRONTEND === 'true') {
  const frontendDist = path.join(__dirname, '../frontend/dist')
  app.use(express.static(frontendDist))

  app.get('*', (_, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'))
  })
}

/* ===============================
 * Global Error Handler
 * =============================== */
app.use((err, req, res, next) => {
  console.error('🔥 ERROR:', err)
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  })
})

/* ===============================
 * Start Server
 * =============================== */
app.listen(PORT, () => {
  console.log(`🚀 EDMS API running at http://localhost:${PORT}`)
})

export default app
