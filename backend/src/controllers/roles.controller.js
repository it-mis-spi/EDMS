import db from '../config/db.js'

/* ===============================
 * GET ALL ROLES
 * =============================== */
export const getRoles = async (req, res) => {
  try {
    // Mengambil semua role, diurutkan berdasarkan ID atau Nama
    const { rows } = await db.query(`
      SELECT id, code, name, description, is_active 
      FROM roles 
      ORDER BY id ASC
    `)
    
    res.json({ success: true, data: rows })
  } catch (err) {
    console.error('GET ROLES ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to fetch roles' })
  }
}

/* ===============================
 * CREATE ROLE
 * =============================== */
export const createRole = async (req, res) => {
  try {
    const { code, name, description } = req.body

    // Validasi sederhana
    if (!code || !name) {
      return res.status(400).json({ success: false, message: 'Code and Name are required' })
    }

    const { rows } = await db.query(
      `INSERT INTO roles (code, name, description) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [code, name, description]
    )

    res.status(201).json({ success: true, data: rows[0], message: 'Role created' })
  } catch (err) {
    console.error('CREATE ROLE ERROR:', err)
    // Cek duplicate code
    if (err.code === '23505') {
      return res.status(400).json({ success: false, message: 'Role code already exists' })
    }
    res.status(500).json({ success: false, message: 'Failed to create role' })
  }
}

/* ===============================
 * UPDATE ROLE
 * =============================== */
export const updateRole = async (req, res) => {
  try {
    const { id } = req.params
    const { code, name, description, is_active } = req.body

    const { rows } = await db.query(
      `UPDATE roles 
       SET code = $1, name = $2, description = $3, is_active = $4 
       WHERE id = $5 
       RETURNING *`,
      [code, name, description, is_active, id]
    )

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Role not found' })
    }

    res.json({ success: true, data: rows[0], message: 'Role updated' })
  } catch (err) {
    console.error('UPDATE ROLE ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to update role' })
  }
}

/* ===============================
 * DELETE ROLE
 * =============================== */
export const deleteRole = async (req, res) => {
  try {
    const { id } = req.params

    // Cek apakah Role sedang dipakai oleh User
    const checkUser = await db.query('SELECT id FROM users WHERE role_id = $1 LIMIT 1', [id])
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete role because it is assigned to users' 
      })
    }

    const { rowCount } = await db.query('DELETE FROM roles WHERE id = $1', [id])

    if (rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Role not found' })
    }

    res.json({ success: true, message: 'Role deleted' })
  } catch (err) {
    console.error('DELETE ROLE ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to delete role' })
  }
}