import bcrypt from 'bcrypt'
import db from '../config/db.js'

/* =========================================
 * 2. UPDATE PROFILE (General Info)
 * ========================================= */
export const updateProfileInfo = async (req, res) => {
  try {
    const userId = req.user.id
    const { name, full_name, division } = req.body

    // --- LOGIKA MENCARI ID DIVISI ---
    let divisiId = null
    
    if (division) {
      // Cari ID berdasarkan nama (Case Insensitive ILIKE)
      const divRes = await db.query(
        `SELECT id FROM divisi WHERE name ILIKE $1 LIMIT 1`, 
        [division.trim()]
      )
      
      if (divRes.rows.length > 0) {
        divisiId = divRes.rows[0].id
      } else {
        // Opsional: Jika nama divisi tidak ada di master data, bisa return error
        // return res.status(400).json({ success: false, message: 'Division name not found in master data' })
      }
    }

    // --- UPDATE DATABASE ---
    // Pastikan kolom di DB adalah 'divisi_id', bukan 'division'
    await db.query(
      `UPDATE users SET name = $1, full_name = $2, divisi_id = $3 WHERE id = $4`,
      [name, full_name, divisiId, userId]
    )

    return res.json({ success: true, message: 'Profile updated successfully' })

  } catch (err) {
    console.error('UPDATE PROFILE ERROR:', err)
    return res.status(500).json({ success: false, message: 'Failed to update profile' })
  }
}

/* =========================================
 * 3. UPDATE SIGNATURES (Files)
 * ========================================= */
export const updateSignatures = async (req, res) => {
  try {
    const userId = req.user.id
    
    // Siapkan query dinamis (karena user mungkin hanya upload salah satu)
    const updates = []
    const values = []
    let counter = 1

    // Cek File Sign 1
    if (req.files && req.files['sign']) {
      updates.push(`sign = $${counter}`)
      // Simpan path file (misal: 'uploads/signatures/file.png')
      values.push(req.files['sign'][0].path.replace(/\\/g, '/')) 
      counter++
    }

    // Cek File Sign 2
    if (req.files && req.files['sign2']) {
      updates.push(`sign2 = $${counter}`)
      values.push(req.files['sign2'][0].path.replace(/\\/g, '/'))
      counter++
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No signature files uploaded' })
    }

    // Tambahkan UserID ke values terakhir
    values.push(userId)

    const query = `
      UPDATE users 
      SET ${updates.join(', ')} 
      WHERE id = $${counter}
    `

    await db.query(query, values)

    return res.json({ success: true, message: 'Signatures updated successfully' })

  } catch (err) {
    console.error('UPDATE SIGNATURE ERROR:', err)
    return res.status(500).json({ success: false, message: 'Failed to update signatures' })
  }
}

/* =========================================
* 4. UPDATE STAMP (File)
* ========================================= */
export const updateStamp = async (req, res) => {
  try {
    const userId = req.user.id
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No stamp file uploaded' })
    }

    const stampPath = req.file.path.replace(/\\/g, '/') 
    await db.query(
      `UPDATE users SET stamp = $1 WHERE id = $2`,
      [stampPath, userId]
    )
    return res.json({ success: true, message: 'Stamp updated successfully' })

  } catch (err) {
    console.error('UPDATE STAMP ERROR:', err)
    return res.status(500).json({ success: false, message: 'Failed to update stamp' })
  }
}

/* =========================================
 * 4. UPDATE PASSWORD
 * =========================================*/
export const updatePassword = async (req, res) => {
  try {
    const userId = req.user.id
    const { password } = req.body

    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' })
    }

    // Hash Password Baru
    const salt = await bcrypt.genSalt(10)
    const hash = await bcrypt.hash(password, salt)

    await db.query(
      `UPDATE users SET password = $1 WHERE id = $2`,
      [hash, userId]
    )

    return res.json({ success: true, message: 'Password updated successfully' })

  } catch (err) {
    console.error('UPDATE PASSWORD ERROR:', err)
    return res.status(500).json({ success: false, message: 'Failed to update password' })
  }
}