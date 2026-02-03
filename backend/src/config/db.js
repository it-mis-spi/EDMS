import pkg from 'pg'
const { Pool } = pkg

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true'
    ? { rejectUnauthorized: false }
    : false,
})

pool.on('connect', () => {
  console.log('✅ PostgreSQL Connected')
})

pool.on('error', (err) => {
  console.error('❌ PostgreSQL Pool Error:', err)
  process.exit(1)
})

export default {
  query: (text, params) => pool.query(text, params),
  pool,
}
