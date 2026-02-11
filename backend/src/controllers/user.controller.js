// backend/src/controllers/user.controller.js
import bcrypt from 'bcrypt'
import db from '../config/db.js'

/* ===============================
 * GET /users
 * Ambil semua user
 * =============================== */
export const listUsers = async (req, res) => {
  try {
    // Kita gunakan LEFT JOIN agar jika role/divisi user NULL (belum diisi),
    // data user tersebut tetap muncul di list.
    const query = `
      SELECT 
        u.id, 
        u.nik, 
        u.name,
        u.full_name, 
        u.is_active,
        u.role_id,
        r.name AS role_name,       -- Mengambil nama role dari tabel roles
        u.divisi_id,
        d.name AS division_name    -- Mengambil nama divisi dari tabel divisi
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      LEFT JOIN divisi d ON u.divisi_id = d.id
      ORDER BY u.created_at DESC   -- Mengurutkan dari user terbaru
    `

    const { rows } = await db.query(query)

    res.json({ 
      success: true, 
      data: rows 
    })

  } catch (err) {
    console.error('LIST USERS ERROR:', err)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch users' 
    })
  }
}

/* ===============================
 * GET /users/:id
 * Ambil user berdasarkan ID
 * =============================== */
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params
    const { rows } = await db.query(
      `SELECT id, nik, name, divisi, role, is_active, sign, created_at
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [id]
    )

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    res.json({ success: true, data: rows[0] })
  } catch (err) {
    console.error('GET USER ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to fetch user' })
  }
}

/* ===============================
 * POST /users
 * Tambah user baru
 * =============================== */
export const createUser = async (req, res) => {
  try {
    // 1. Ambil data text dari body
    const { nik, password, name, full_name, divisi_id, role_id, is_active = true } = req.body

    // 2. [PERBAIKAN] Ambil file path dari req.file (hasil dari Multer)
    // Jika ada file, ambil path-nya dan ubah backslash (\) jadi slash (/) agar aman di URL
    // Jika tidak ada file, set null
    const signPath = req.file ? req.file.path.replace(/\\/g, "/") : null

    if (!nik || !password || !name) {
      return res.status(400).json({ success: false, message: 'NIK, password, name required' })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    // 3. [PERBAIKAN] Update Query SQL
    // Tambahkan kolom 'sign' dan placeholder '$8'
    const { rows } = await db.query(
      `INSERT INTO users 
        (nik, password, name, full_name, divisi_id, role_id, is_active, sign)
       VALUES 
        ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, nik, name, full_name, divisi_id, role_id, is_active, sign`,
      [
        nik, 
        hashedPassword, 
        name, 
        full_name, 
        divisi_id || null, // Handle jika string kosong/"null"
        role_id || null,   // Handle jika string kosong/"null"
        is_active,
        signPath // Masukkan path file ke urutan ke-8
      ]
    )

    res.status(201).json({ success: true, data: rows[0] })
  } catch (err) {
    console.error('CREATE USER ERROR:', err)
    // Handle error jika NIK sudah ada
    if (err.code === '23505') {
       return res.status(400).json({ success: false, message: 'NIK sudah terdaftar' })
    }
    res.status(500).json({ success: false, message: 'Failed to create user' })
  }
}

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params
    const { password, name, full_name, role_id, divisi_id, is_active } = req.body

    const fields = []
    const values = []
    let idx = 1

    if (password) {
      const hashed = await bcrypt.hash(password, 12)
      fields.push(`password = $${idx++}`)
      values.push(hashed)
    }

    if (name !== undefined) {
      fields.push(`name = $${idx++}`)
      values.push(name)
    }

    if (full_name !== undefined) {
      fields.push(`full_name = $${idx++}`)
      values.push(full_name)
    }

    if (role_id !== undefined) {
      fields.push(`role_id = $${idx++}`)
      values.push(role_id)
    }

    if (divisi_id !== undefined) {
      fields.push(`divisi_id = $${idx++}`)
      values.push(divisi_id)
    }

    if (is_active !== undefined) {
      fields.push(`is_active = $${idx++}`)
      values.push(is_active)
    }

    if (!fields.length)
      return res.status(400).json({ success:false, message:'Nothing to update' })

    values.push(id)

    const { rows } = await db.query(
      `UPDATE users 
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx}
       RETURNING id, nik, name, full_name, role_id, divisi_id, is_active`,
      values
    )

    res.json({ success:true, data: rows[0] })

  } catch (err) {
    console.error('UPDATE USER ERROR:', err)
    res.status(500).json({ success:false, message: err.message })
  }
}

/* ===============================
 * DELETE /users/:id
 * Hapus user
 * =============================== */
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params

    await db.query(`DELETE FROM users WHERE id = $1`, [id])

    res.json({ success: true, message: 'User deleted' })
  } catch (err) {
    console.error('DELETE USER ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to delete user' })
  }
}

export const getDivisions = async (req, res) => {
  try {
    const result = await db.query('SELECT id, name FROM divisions ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch divisions' });
  }
}

// Get all roles
export const getRoles = async (req, res) => {
  try {
    const result = await db.query('SELECT id, name FROM roles ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch roles' });
  }
}

/* ===============================
 * PUT /users/:id/reset-password
 * Reset password user -> spi123
 * =============================== */
export const resetPassword = async (req, res) => {
  try {
    const { id } = req.params

    const user = await db.query(
      'SELECT nik FROM users WHERE id=$1',
      [id]
    )

    if (!user.rows.length)
      return res.status(404).json({ message: 'User tidak ditemukan' })

    const defaultPassword = 'spi123'
    const hashed = await bcrypt.hash(defaultPassword, 10)

    await db.query(
      'UPDATE users SET password=$1 WHERE id=$2',
      [hashed, id]
    )

    res.json({ message: 'Password berhasil direset' })

  } catch (err) {
    console.error('RESET PASSWORD ERROR:', err)
    res.status(500).json({ message: 'Gagal reset password' })
  }
}
