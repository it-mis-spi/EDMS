// backend/src/controllers/document.controller.js
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs/promises'
import { existsSync } from 'fs'
import db from '../config/db.js'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import { sendNtfyNotification } from '../utils/ntfy.js' 

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const filePath = path.join(__dirname, '../../uploads/documents')
const UPLOAD_DIR = path.join(process.cwd(), 'uploads/documents')


/* ===============================
 * List documents (optional filter by status)
 * =============================== */
export const listDocuments = async (req, res) => {
  try {
    const userId = req.user.id
    
    // 1. Ambil Parameter
    const { status, search, page = 1, limit = 10 } = req.query
    const offset = (parseInt(page) - 1) * parseInt(limit)

    // --- QUERY BUILDER DINAMIS ---
    let values = [userId] 
    
    // Gunakan alias 'd' untuk tabel documents jika mau, atau langsung nama kolom
    // Di sini saya pakai nama tabel langsung agar whereClause Anda sebelumnya tetap jalan
    let whereClause = `WHERE created_by = $1`

    if (status) {
      values.push(status)
      whereClause += ` AND status = $${values.length}`
    }

    if (search) {
      values.push(`%${search}%`)
      whereClause += ` AND title ILIKE $${values.length}`
    }

// ... kode sebelumnya (params, whereClause, dll) ...

    // --- QUERY DATA UTAMA ---
const queryDataValues = [...values, parseInt(limit), offset]
    
    const queryData = `
      SELECT 
        d.id, 
        d.title, 
        d.status, 
        d.created_at, 
        d.sent_at,
        
        -- Subquery 1: Ambil waktu tanda tangan terakhir (dari document_signers)
        (
          SELECT MAX(signed_at) 
          FROM document_signers 
          WHERE document_id = d.id
        ) as signed_at,

        -- Subquery 2: Ambil Next Signer (Orang yang statusnya 'pending' dengan urutan terkecil)
        (
            SELECT u.name
            FROM document_signers ds
            JOIN users u ON u.id = ds.user_id
            WHERE ds.document_id = d.id 
              AND ds.status = 'pending'   -- Cek kolom status di tabel document_signers
            ORDER BY ds.sign_order ASC    -- Cek kolom sign_order
            LIMIT 1
        ) as next_signer

      FROM documents d
      ${whereClause}
      ORDER BY d.created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `

// ... kode selanjutnya (count query, dll) ...

    // --- QUERY TOTAL COUNT ---
    const queryCount = `
      SELECT COUNT(*) as total 
      FROM documents 
      ${whereClause}
    `

    // Eksekusi
    const [dataResult, countResult] = await Promise.all([
      db.query(queryData, queryDataValues),
      db.query(queryCount, values)
    ])

    const totalItems = parseInt(countResult.rows[0].total)
    const totalPages = Math.ceil(totalItems / parseInt(limit))

    res.json({
      success: true,
      data: dataResult.rows,
      meta: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalItems,
        totalPages: totalPages
      }
    })

  } catch (err) {
    console.error('LIST DOCUMENTS ERROR:', err)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch documents',
    })
  }
}




/* ===============================
 * Upload document
 * =============================== */
export const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File required',
      })
    }

    const { originalname, filename } = req.file
    const fullPath = path.join(UPLOAD_DIR, filename)

    const { rows } = await db.query(
      `
      INSERT INTO documents (
        title,
        file_path,
        status,
        created_by
      )
      VALUES ($1, $2, 'draft', $3)
      RETURNING id
      `,
      [originalname, fullPath, req.user.id]
    )

    res.status(201).json({
      success: true,
      data: { id: rows[0].id },
    })
  } catch (err) {
    console.error('UPLOAD DOCUMENT ERROR:', err)
    res.status(500).json({
      success: false,
      message: 'Failed to upload document',
    })
  }
}



/* ===============================
 * Get PDF file (inline)
 * =============================== */
export const getDocumentFile = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const { rows } = await db.query(
      `
      SELECT d.file_path
      FROM documents d
      LEFT JOIN document_signers ds
        ON ds.document_id = d.id AND ds.user_id = $2
      WHERE d.id = $1 AND (d.created_by = $2 OR ds.user_id = $2)
      LIMIT 1
      `,
      [id, userId]
    )

    if (!rows.length) {
      return res.status(404).json({ message: 'File not found' })
    }

    const filePath = rows[0].file_path

    await fs.access(filePath)

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', 'inline')
    res.setHeader('Cache-Control', 'no-store')

    res.sendFile(filePath)
  } catch (err) {
    console.error('GET FILE ERROR:', err)
    res.status(500).json({ message: 'Failed to load document file' })
  }
}



/* ===============================
 * Get document metadata
 * =============================== */
export const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params

    const { rows } = await db.query(
      `
      SELECT d.id, d.title, d.status, d.file_path, d.created_at
        FROM documents d
        LEFT JOIN document_signers ds
          ON ds.document_id = d.id AND ds.user_id = $2
        WHERE d.id = $1
          AND (d.created_by = $2 OR ds.user_id = $2)
        LIMIT 1
      `,
      [id, req.user.id]
    )

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      })
    }

    res.json({ success: true, data: rows[0] })
  } catch (err) {
    console.error('GET DOCUMENT ERROR:', err)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch document',
    })
  }
}

/* ===============================
 * Delete document (ONLY DRAFT)
 * =============================== */
export const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const { rows } = await db.query(
      `
      SELECT file_path, status
      FROM documents
      WHERE id = $1 AND created_by = $2
      `,
      [id, userId]
    )

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      })
    }

    const doc = rows[0]

    if (doc.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: 'Only draft documents can be deleted',
      })
    }

    await db.query(
      `DELETE FROM documents WHERE id = $1`,
      [id]
    )

    try {
      await fs.unlink(doc.file_path)
    } catch (err) {
      console.warn('FILE DELETE WARNING:', err.message)
    }

    return res.json({
      success: true,
      message: 'Document deleted',
    })
  } catch (err) {
    console.error('DELETE DOCUMENT ERROR:', err)
    return res.status(500).json({
      success: false,
      message: 'Failed to delete document',
    })
  }
}


/* ===============================
 * Send document (draft → pending)
 * =============================== */


export const sendDocument = async (req, res) => {

  try {
    const { id } = req.params
    const { signers } = req.body
    const userId = req.user.id

    if (!Array.isArray(signers) || signers.length === 0) {
      return res.status(400).json({ success: false, message: 'Signer list required' })
    }

    await db.query('BEGIN') 

    /* ===============================
     * 1. VALIDASI DOCUMENT
     * =============================== */
    const docRes = await db.query(
      `SELECT title, status, created_by FROM documents WHERE id = $1`, 
      [id]
    )

    if (!docRes.rows.length) throw new Error('Document not found')
    
    const doc = docRes.rows[0]

    if (doc.created_by !== userId) throw new Error('Access denied')
    if (doc.status !== 'draft') throw new Error('Only draft documents can be sent')

    /* ===============================
     * 2. INSERT SIGNERS
     * =============================== */
    for (const signer of signers) {
      await db.query(
        `INSERT INTO document_signers (document_id, user_id, sign_order) VALUES ($1, $2, $3)`,
        [id, signer.user_id, signer.order || 1]
      )
    }

    /* ===============================
     * 3. UPDATE DOCUMENT STATUS
     * =============================== */
    await db.query(
      `UPDATE documents SET status = 'pending', sent_at = NOW() WHERE id = $1`,
      [id]
    )

    /* ===============================
     * 4. KIRIM NOTIFIKASI SPESIFIK (PERBAIKAN)
     * =============================== */
    
    // A. Cari urutan paling kecil (Antrian Pertama)
    const minOrder = Math.min(...signers.map(s => s.order || 1))

    // B. Ambil User ID siapa saja yang ada di urutan pertama
    const firstSignerIds = signers
        .filter(s => (s.order || 1) === minOrder)
        .map(s => s.user_id)

    if (firstSignerIds.length > 0) {
      // C. Ambil NIK dari database berdasarkan User ID tersebut
      // Kita gunakan ANY($1::int[]) untuk query banyak ID sekaligus
      const userRes = await db.query(
        `SELECT nik FROM users WHERE id = ANY($1::int[])`,
        [firstSignerIds]
      )

      // D. Loop hasil query dan kirim notifikasi ke masing-masing NIK
      for (const userRow of userRes.rows) {
        if (userRow.nik) {
           // Panggil helper dengan NIK spesifik dan Judul Dokumen
           sendNtfyNotification(userRow.nik, doc.title)
        }
      }
    }

    await db.query('COMMIT') 

    res.json({
      success: true,
      message: 'Document sent to signers',
    })

  } catch (err) {
    await db.query('ROLLBACK') 
    console.error('SEND DOCUMENT ERROR:', err.message)

    res.status(400).json({
      success: false,
      message: err.message,
    })
  } finally {
    db.release() 
  }
}


// GET /documents/to-sign
export const getDocumentsToSign = async (req, res) => {
  try {
    const userId = req.user.id

    const { rows } = await db.query(`
      SELECT d.id, d.title, d.status, d.created_at, ds.sign_order
      FROM documents d
      JOIN document_signers ds
        ON d.id = ds.document_id
      WHERE ds.user_id = $1
        AND ds.status = 'pending' -- User ini belum tanda tangan
        
        -- === TAMBAHAN LOGIC SEQUENTIAL ===
        -- Pastikan TIDAK ADA signer lain di dokumen ini
        -- yang urutannya lebih kecil (antrian sebelumnya)
        -- tapi statusnya masih 'pending' (belum selesai)
        AND NOT EXISTS (
          SELECT 1 
          FROM document_signers prev_ds 
          WHERE prev_ds.document_id = d.id 
            AND prev_ds.sign_order < ds.sign_order 
            AND prev_ds.status = 'pending'
        )
        -- ================================

      ORDER BY ds.sign_order ASC, d.created_at ASC
    `, [userId])

    return res.json({
      success: true,
      data: rows
    })
  } catch (err) {
    console.error('GET DOCUMENTS TO SIGN ERROR:', err)
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch documents'
    })
  }
}


// GET /documents/count-need-sign
export const getNeedSignCount = async (req, res) => {
  try {
    const userId = req.user.id

    const { rows } = await db.query(`
      SELECT COUNT(*) as count
      FROM documents d
      JOIN document_signers ds ON d.id = ds.document_id
      WHERE ds.user_id = $1
        AND ds.status = 'pending'
        
        -- LOGIKA SEQUENTIAL (NOT EXIST)
        AND NOT EXISTS (
          SELECT 1 
          FROM document_signers prev_ds 
          WHERE prev_ds.document_id = d.id 
            AND prev_ds.sign_order < ds.sign_order 
            AND prev_ds.status = 'pending'
        )
    `, [userId])

    return res.json({
      success: true,
      // Postgres COUNT mengembalikan string/bigint, perlu di-convert ke Number
      count: Number(rows[0].count) 
    })
  } catch (err) {
    console.error('GET COUNT ERROR:', err)
    return res.status(500).json({ success: false, message: 'Error' })
  }
}

// backend/src/controllers/document.controller.js

/* ===============================
 * Get Document Count by Status
 * (Digunakan untuk Badge Sidebar)
 * =============================== */
export const getDocumentCount = async (req, res) => {
  try {
    const userId = req.user.id
    const { status } = req.query // Menangkap parameter ?status=...

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status parameter is required' })
    }

    let query = ''
    let params = []

    // LOGIKA KHUSUS:
    // Jika status 'pending', kita juga hitung yang 'in_progress'
    // karena bagi pengirim, 'in_progress' itu masih belum selesai (masih pending)
    if (status === 'pending') {
      query = `
        SELECT COUNT(*) as count 
        FROM documents 
        WHERE created_by = $1 
          AND status IN ('pending')
      `
      params = [userId]
    } 
    // Jika status spesifik lain (misal: 'signed', 'draft')
    else {
      query = `
        SELECT COUNT(*) as count 
        FROM documents 
        WHERE created_by = $1 
          AND status = $2
      `
      params = [userId, status]
    }

    const { rows } = await db.query(query, params)

    return res.json({
      success: true,
      count: Number(rows[0].count) // Postgres count return BigInt/String, convert ke Number
    })

  } catch (err) {
    console.error('GET DOCUMENT COUNT ERROR:', err)
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch count'
    })
  }
}


export const downloadDocument = async (req, res) => { 
  try {
    const { id } = req.params

    // 1. Ambil path file dari database
    const { rows } = await db.query('SELECT file_path, title FROM documents WHERE id = $1', [id])
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Document not found' })
    }

    const doc = rows[0]
    // Pastikan path absolut
    const filePath = path.resolve(doc.file_path)

    // 2. Cek apakah file fisik ada
    if (!fs.access(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on server' })
    }

    // 3. Kirim file sebagai attachment (Force Download)
    // 'res.download' otomatis set header Content-Disposition: attachment
    res.download(filePath, `${doc.title}.pdf`) 

  } catch (err) {
    console.error('DOWNLOAD ERROR:', err)
    res.status(500).json({ success: false, message: 'Download failed' })
  }
}

export const historyDocuments = async (req, res) => {
  try {
    const userId = req.user.id
    const { search = '', page = 1, limit = 10 } = req.query

    const pageNum = Number(page)
    const limitNum = Number(limit)
    const offset = (pageNum - 1) * limitNum

    const values = [userId]
    let param = 2

    let searchClause = ''
    if (search) {
      values.push(`%${search}%`)
      searchClause = `AND d.title ILIKE $${param}`
      param++
    }

    /* ===============================
     * IMPORTANT:
     * signed = approved OR signed
     * =============================== */
    const statusFilter = `
      AND LOWER(ds.status) IN ('signed','approved','rejected')
    `

    const dataQuery = `
      SELECT
        d.id,
        d.title,
        d.status AS status,
        u_creator.full_name,
        ds.status AS status,
        ds.signed_at,
        ds.created_at
      FROM document_signers ds
      JOIN documents d ON d.id = ds.document_id
      LEFT JOIN users u_creator ON u_creator.id = d.created_by
      WHERE ds.user_id = $1
      ${statusFilter}
      ${searchClause}
      ORDER BY COALESCE(ds.signed_at, ds.created_at) DESC
      LIMIT $${param} OFFSET $${param + 1}
    `

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM document_signers ds
      JOIN documents d ON d.id = ds.document_id
      WHERE ds.user_id = $1
      ${statusFilter}
      ${searchClause}
    `

    const [dataResult, countResult] = await Promise.all([
      db.query(dataQuery, [...values, limitNum, offset]),
      db.query(countQuery, values)
    ])

    /* ===============================
     * MAP STATUS → FRONTEND CONSISTENT
     * =============================== */
    const normalizeStatus = (s) => {
      if (!s) return null
      s = s.toLowerCase()
      if (s === 'approved') return 'signed'
      return s
    }

    const mappedData = dataResult.rows.map(row => ({
      document: {
        id: row.id,
        title: row.title,
        created_by: row.full_name || '-'
      },
      status: normalizeStatus(row.status),
      created_at: row.signed_at || row.created_at
    }))

    const totalItems = Number(countResult.rows[0].total)
    const totalPages = Math.ceil(totalItems / limitNum)

    return res.json({
      success: true,
      data: mappedData,
      meta: {
        page: pageNum,
        limit: limitNum,
        total: totalItems,
        totalPages
      }
    })

  } catch (err) {
    console.error('HISTORY DOCUMENTS ERROR:', err)
    return res.status(500).json({
      success: false,
      message: err.message
    })
  }
}

export const getDraftDocuments = async (req, res) => {
  try {
    const userId = req.user.id

    const result = await db.query(`
      SELECT
        d.id,
        d.title,
        d.status,
        d.created_at,
        u.full_name AS created_by
      FROM documents d
      LEFT JOIN users u ON u.id = d.created_by
      WHERE d.created_by = $1
        AND d.status = 'draft'
      ORDER BY d.created_at DESC
    `, [userId])

    res.json({
      success: true,
      data: result.rows
    })

  } catch (err) {
    console.error('GET DRAFT DOCUMENTS ERROR:', err)
    res.status(500).json({
      message: 'Failed to fetch draft documents'
    })
  }
}
