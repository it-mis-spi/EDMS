import pool from '../config/db.js'

// GET /master/roles
export const getRoles = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name
      FROM roles
      ORDER BY name
    `)

    res.json(result.rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch roles' })
  }
}

// GET /master/divisions
export const getDivisions = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name
      FROM divisions
      ORDER BY name
    `)

    res.json(result.rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch divisions' })
  }
}
