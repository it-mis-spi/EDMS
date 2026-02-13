import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import db from '../config/db.js' // pool / prisma / knex

export const login = async (req, res) => {
  try {
    const { nik, password } = req.body

    if (!nik || !password) {
      return res.status(400).json({
        success: false,
        message: 'NIK dan password wajib diisi',
      })
    }

    // contoh query (Postgres)
    const userQuery = `
      SELECT id, nik, name, password
      FROM users
      WHERE nik = $1
      LIMIT 1
    `
    const { rows } = await db.query(userQuery, [nik])

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'NIK atau password salah',
      })
    }

    const user = rows[0]

    const isValid = await bcrypt.compare(password, user.password)
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'password salah',
      })
    }

    const token = jwt.sign(
      {
        id: user.id,
        nik: user.nik,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    )

    return res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          nik: user.nik,
          name: user.name,
        },
        token,
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({
      success: false,
      message: 'Server error',
    })
  }
}


export const getMe = async (req, res) => {
  try {
    const userId = req.user.id

    // Kita gunakan alias 'u' untuk users, 'd' untuk divisi, 'r' untuk roles
    const query = `
      SELECT
        u.id,
        u.nik,
        u.name,
        u.full_name,
        u.sign,
        u.sign2,
        u.stamp,
        u.created_at,
        d.name AS division,  -- Mengambil kolom 'name' dari tabel divisi, kita alias sebagai 'division'
        r.name AS role       -- Mengambil kolom 'name' dari tabel roles (jika ada)
      FROM users u
      LEFT JOIN divisi d ON u.divisi_id = d.id
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE u.id = $1
      LIMIT 1
    `

    const { rows } = await db.query(query, [userId])

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      })
    }

    return res.json({
      success: true,
      data: rows[0],
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({
      success: false,
      message: 'Server error',
    })
  }
}

