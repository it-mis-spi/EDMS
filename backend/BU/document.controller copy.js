// backend/src/controllers/document.controller.js
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs/promises'
import db from '../config/db.js'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const filePath = path.join(__dirname, '../../uploads/documents')

/* ===============================
 * List documents (optional filter by status)
 * =============================== */
export const listDocuments = async (req, res) => {
  try {
    const { status } = req.query

    let query = `
      SELECT
        id,
        title,
        status,
        created_at
      FROM documents
    `
    const params = []

    if (status) {
      query += ` WHERE status = $1`
      params.push(status)
    }

    query += ` ORDER BY created_at DESC`

    const { rows } = await db.query(query, params)

    res.json({
      success: true,
      data: rows,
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

    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      })
    }

    const { originalname, filename } = req.file


    const { rows } = await db.query(
      `
      INSERT INTO documents (
        title,
        file_path,
        status,
        created_by
      )
      VALUES ($1, $2, $3, $4)
      RETURNING id
      `,
      [
        originalname,
        filePath,
        'draft',          // ⬅️ WAJIB eksplisit
        req.user.id,
      ]
    )

    res.status(201).json({
      success: true,
      data: {
        id: rows[0].id,
      },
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

    const { rows } = await db.query(
      'SELECT file_path FROM documents WHERE id = $1',
      [id]
    )
    if (!rows.length) return res.status(404).json({ message: 'File not found' })

    const filePath = path.resolve(rows[0].file_path)

    // Cek apakah file ada
    try {
      await fs.access(filePath)
    } catch {
      return res.status(404).json({ message: 'File missing on server' })
    }

    // Kirim file sebagai inline PDF
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', 'inline')
    res.setHeader('Cache-Control', 'no-store')

    res.sendFile(filePath, (err) => {
      if (err) console.error('SEND FILE ERROR:', err)
    })
  } catch (err) {
    console.error('GET FILE ERROR:', err)
    res.status(500).json({ message: 'Internal server error' })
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
      SELECT
        d.id,
        d.title,
        d.file_path,
        d.status,
        d.created_by,
        d.created_at
      FROM documents d
      WHERE d.id = $1
      LIMIT 1
      `,
      [id]
    )

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      })
    }

    res.json({
      success: true,
      data: rows[0],
    })
  } catch (err) {
    console.error('GET DOCUMENT ERROR:', err)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch document',
    })
  }
}


/* ===============================
 * Sign document (add "SIGNED" text)
 * =============================== */

export const signDocument = async (req, res) => {
  try {
    const { id } = req.params
    const { page, xRatio, yRatio, widthRatio } = req.body
    const userId = req.user.id   // ← dari JWT

    /* ===============================
     * VALIDASI INPUT
     * =============================== */
    if (
      page === undefined ||
      xRatio === undefined ||
      yRatio === undefined ||
      widthRatio === undefined
    ) {
      return res.status(400).json({ message: 'Invalid payload' })
    }

    /* ===============================
     * GET DOCUMENT
     * =============================== */
    const docResult = await db.query(
      'SELECT file_path FROM documents WHERE id = $1',
      [id]
    )

    if (!docResult.rows.length) {
      return res.status(404).json({ message: 'Document not found' })
    }

    /* ===============================
     * GET USER (INI YANG HILANG SEBELUMNYA)
     * =============================== */
    const userResult = await db.query(
      'SELECT sign FROM users WHERE id = $1',
      [userId]
    )

    if (!userResult.rows.length || !userResult.rows[0].sign) {
      return res.status(400).json({
        message: 'User signature not found',
      })
    }

    const userSignPath = userResult.rows[0].sign
    const pdfPath = path.resolve(docResult.rows[0].file_path)

    /* ===============================
     * LOAD PDF
     * =============================== */
    const pdfBytes = await fs.readFile(pdfPath)
    const pdfDoc = await PDFDocument.load(pdfBytes)

    const pageIndex = Number(page) - 1
    const pdfPage = pdfDoc.getPages()[pageIndex]

    if (!pdfPage) {
      return res.status(400).json({ message: 'Invalid page number' })
    }

    const { width, height } = pdfPage.getSize()

    /* ===============================
     * LOAD SIGNATURE IMAGE
     * =============================== */
    const signImageBytes = await fs.readFile(
      path.join(process.cwd(), userSignPath)
    )

    const signImage = userSignPath.endsWith('.png')
      ? await pdfDoc.embedPng(signImageBytes)
      : await pdfDoc.embedJpg(signImageBytes)

    /* ===============================
     * HITUNG KOORDINAT
     * =============================== */
    const x = xRatio * width
    const sigWidth = widthRatio * width
    const sigHeight =
      (signImage.height / signImage.width) * sigWidth

    const y =
      height - (yRatio * height) - sigHeight

    /* ===============================
     * DRAW SIGNATURE
     * =============================== */
    pdfPage.drawImage(signImage, {
      x,
      y,
      width: sigWidth,
      height: sigHeight,
    })

    /* ===============================
     * SAVE PDF
     * =============================== */
    const signedPdf = await pdfDoc.save()
    await fs.writeFile(pdfPath, signedPdf)

    return res.json({
      success: true,
      message: 'Document signed successfully',
    })
  } catch (err) {
    console.error('===== SIGN DOCUMENT ERROR =====')
    console.error(err)
    return res.status(500).json({
      message: 'Failed to sign document',
    })
  }
}  

