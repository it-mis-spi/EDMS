import db from '../config/db.js'
import bcrypt from 'bcrypt'

/* ======================================================
   GET /auth/me
   ====================================================== */
export const getMe = async (req, res) => {
  try {
    const userId = req.user.id

    const { rows } = await db.query(`
      SELECT 
        u.id,
        u.nik,
        u.name,
        u.full_name,
        r.name AS role,
        d.name AS division,
        u.sign,
        u.sign2
      FROM users u
      LEFT JOIN roles r ON r.id = u.role_id
      LEFT JOIN divisi d ON d.id = u.divisi_id
      WHERE u.id = $1
      LIMIT 1
    `, [userId])

    res.json({ success: true, data: rows[0] })

  } catch (err) {
    console.error('GET ME ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to get profile' })
  }
}


/* ======================================================
   PUT /auth/profile
   ====================================================== */
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id
    const { name, full_name, division } = req.body

    // cari id divisi dari nama divisi
    let divisiId = null
    if (division) {
      const div = await db.query(
        `SELECT id FROM divisi WHERE name = $1 LIMIT 1`,
        [division]
      )
      if (div.rows.length) divisiId = div.rows[0].id
    }

    const { rows } = await db.query(`
      UPDATE users
      SET name = $1,
          full_name = $2,
          divisi_id = $3
      WHERE id = $4
      RETURNING id, name, full_name
    `, [name, full_name, divisiId, userId])

    res.json({ success: true, data: rows[0] })

  } catch (err) {
    console.error('UPDATE PROFILE ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to update profile' })
  }
}


/* ======================================================
   PUT /auth/profile/signatures
   ====================================================== */
export const updateSignatures = async (req, res) => {
  try {
    const userId = req.user.id

    let signPath = null
    let sign2Path = null

    if (req.files?.sign)
      signPath = req.files.sign[0].path.replace(/\\/g, "/")

    if (req.files?.sign2)
      sign2Path = req.files.sign2[0].path.replace(/\\/g, "/")

    const { rows } = await db.query(`
      UPDATE users
      SET
        sign = COALESCE($1, sign),
        sign2 = COALESCE($2, sign2)
      WHERE id = $3
      RETURNING sign, sign2
    `, [signPath, sign2Path, userId])

    res.json({ success: true, data: rows[0] })

  } catch (err) {
    console.error('UPDATE SIGN ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to update signatures' })
  }
}


/* ======================================================
   PUT /auth/profile/password
   ====================================================== */
export const updatePassword = async (req, res) => {
  try {
    const userId = req.user.id
    const { password } = req.body

    if (!password || password.length < 4)
      return res.status(400).json({ success: false, message: 'Password too short' })

    const hashed = await bcrypt.hash(password, 12)

    await db.query(
      `UPDATE users SET password = $1 WHERE id = $2`,
      [hashed, userId]
    )

    res.json({ success: true, message: 'Password updated' })

  } catch (err) {
    console.error('UPDATE PASSWORD ERROR:', err)
    res.status(500).json({ success: false, message: 'Failed to change password' })
  }
}
