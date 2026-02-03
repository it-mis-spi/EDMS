import db from '../config/db.js'

/* ===============================
 * GET ALL DIVISIONS
 * =============================== */
export const getDivisions = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT id, code, name, description, is_active 
      FROM divisi 
      ORDER BY name ASC
    `)
    
    res.json({ success: true, data: rows })
  } catch (err) {
    console.error('GET DIVISIONS ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to fetch divisions' })
  }
}

/* ===============================
 * CREATE DIVISION
 * =============================== */
export const createDivision = async (req, res) => {
  try {
    const { code, name, description } = req.body

    if (!code || !name) {
      return res.status(400).json({ success: false, message: 'Code and Name are required' })
    }

    const { rows } = await db.query(
      `INSERT INTO divisi (code, name, description) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [code, name, description]
    )

    res.status(201).json({ success: true, data: rows[0], message: 'Division created' })
  } catch (err) {
    console.error('CREATE DIVISION ERROR:', err)
    if (err.code === '23505') {
      return res.status(400).json({ success: false, message: 'Division code already exists' })
    }
    res.status(500).json({ success: false, message: 'Failed to create division' })
  }
}

/* ===============================
 * UPDATE DIVISION
 * =============================== */
export const updateDivision = async (req, res) => {
  try {
    const { id } = req.params
    const { code, name, description, is_active } = req.body

    const { rows } = await db.query(
      `UPDATE divisi 
       SET code = $1, name = $2, description = $3, is_active = $4 
       WHERE id = $5 
       RETURNING *`,
      [code, name, description, is_active, id]
    )

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Division not found' })
    }

    res.json({ success: true, data: rows[0], message: 'Division updated' })
  } catch (err) {
    console.error('UPDATE DIVISION ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to update division' })
  }
}

/* ===============================
 * DELETE DIVISION
 * =============================== */
export const deleteDivision = async (req, res) => {
  try {
    const { id } = req.params

    // Cek relasi ke user
    const checkUser = await db.query('SELECT id FROM users WHERE divisi_id = $1 LIMIT 1', [id])
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete division because users belong to it' 
      })
    }

    const { rowCount } = await db.query('DELETE FROM divisi WHERE id = $1', [id])

    if (rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Division not found' })
    }

    res.json({ success: true, message: 'Division deleted' })
  } catch (err) {
    console.error('DELETE DIVISION ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to delete division' })
  }
}