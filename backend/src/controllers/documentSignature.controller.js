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
 * Sign document (draw signature image)
 * =============================== */
export const signDocument = async (req, res) => {
  try {
    const { id } = req.params
    const { page, xRatio, yRatio, widthRatio } = req.body
    const userId = req.user.id

    /* ===============================
     * VALIDASI INPUT
     * =============================== */
    if (
      page === undefined ||
      xRatio === undefined ||
      yRatio === undefined ||
      widthRatio === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payload',
      })
    }

    /* ===============================
     * GET DOCUMENT
     * =============================== */
    const docResult = await db.query(
      `
      SELECT id, file_path, status
      FROM documents
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    )

    if (!docResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      })
    }

    const document = docResult.rows[0]

    /* ===============================
     * VALIDASI STATUS
     * =============================== */
    if (!['draft', 'pending', 'in_progres'].includes(document.status)) {
      return res.status(400).json({
        success: false,
        message: `Document cannot be signed (status: ${document.status})`,
      })
    }


    /* ===============================
      * VALIDASI SIGNER
      * =============================== */
      const signerRes = await db.query(
        `
        SELECT id, status
        FROM document_signers
        WHERE document_id = $1 AND user_id = $2
        `,
        [id, userId]
      )

      if (!signerRes.rows.length) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned as signer',
        })
      }

      if (signerRes.rows[0].status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Document already signed or rejected',
        })
      }


    /* ===============================
     * GET USER SIGNATURE
     * =============================== */
    const userResult = await db.query(
      `SELECT sign FROM users WHERE id = $1 LIMIT 1`,
      [userId]
    )

    if (!userResult.rows.length || !userResult.rows[0].sign) {
      return res.status(400).json({
        success: false,
        message: 'User signature not found',
      })
    }

    const userSignPath = userResult.rows[0].sign
    const pdfPath = path.resolve(document.file_path)

    /* ===============================
     * LOAD PDF
     * =============================== */
    const pdfBytes = await fs.readFile(pdfPath)
    const pdfDoc = await PDFDocument.load(pdfBytes)

    const pageIndex = Number(page) - 1
    const pdfPage = pdfDoc.getPages()[pageIndex]

    if (!pdfPage) {
      return res.status(400).json({
        success: false,
        message: 'Invalid page number',
      })
    }

    const { width, height } = pdfPage.getSize()

    /* ===============================
     * LOAD SIGN IMAGE
     * =============================== */
    const signImageBytes = await fs.readFile(
      path.join(process.cwd(), userSignPath)
    )

    const signImage = userSignPath.endsWith('.png')
      ? await pdfDoc.embedPng(signImageBytes)
      : await pdfDoc.embedJpg(signImageBytes)

    /* ===============================
     * HITUNG KOORDINAT (RATIO → PDF)
     * =============================== */
    const x = xRatio * width
    const sigWidth = widthRatio * width
    const sigHeight =
      (signImage.height / signImage.width) * sigWidth

    const y = height - (yRatio * height) - sigHeight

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

    // Set document ke in_progress saat ada tanda tangan pertama
    await db.query(`
      UPDATE documents
      SET status = 'in_progress'
      WHERE id = $1 AND status = 'draft'
    `, [id])

    /* ===============================
     * INSERT SIGNATURE LOG
     * =============================== */
    await db.query(
      `
      INSERT INTO document_signatures
        (document_id, user_id, page, x, y, signed_by)
      VALUES
        ($1, $2, $3, $4, $5, $6)
      `,
      [
        id,
        userId,
        page,
        x,          // koordinat FINAL PDF
        y,          // koordinat FINAL PDF
        userId,     // signed_by (NOT NULL)
      ]
    )

    // setelah user menandatangani
      await db.query(
        `
        UPDATE document_signers
        SET status = 'signed',
            signed_at = NOW()
        WHERE document_id = $1 AND user_id = $2
        `,
        [id, userId]
      )

      // cek sisa signer yang belum tanda tangan
// ... code sebelumnya ...

    // C. Cek Status Seluruh Dokumen
    const pendingRes = await db.query(
      `SELECT COUNT(*) AS pending_count FROM document_signers WHERE document_id = $1 AND status = 'pending'`,
      [id]
    )

    const isCompleted = Number(pendingRes.rows[0].pending_count) === 0
    
    // --- LOGIKA PENENTUAN STATUS DOKUMEN ---
    // Cek apakah di antara elemen yang dikirim ada tipe 'reject_stamp'
    const isRejected = elements.some(el => el.type === 'reject_stamp')

    let newStatus = 'in_progress'

    if (isRejected) {
        newStatus = 'rejected' // <--- JIKA ADA STAMP REJECT, STATUS JADI REJECTED
    } else if (isCompleted) {
        newStatus = 'signed'
    }

    await db.query(`UPDATE documents SET status = $1 WHERE id = $2`, [newStatus, id])

    // Kirim notifikasi ke signer berikutnya, jika dokumen belum selesai
      if (!isCompleted && newStatus !== 'rejected') {
        // Ambil signer berikut yang masih pending
        const nextSigners = await db.query(
          `SELECT u.id AS user_id, u.nik FROM document_signers ds
          JOIN users u ON u.id = ds.user_id
          WHERE ds.document_id = $1 AND ds.status = 'pending'`,
          [id]
        )

        for (const signer of nextSigners.rows) {
          const targetNik = signer.nik
          const documentTitle = document.title || 'Unknown Document'
          sendNtfyNotification(targetNik, documentTitle)
        }
      }

      // Jika dokumen rejected, bisa kirim notifikasi ke creator / admin
      if (newStatus === 'rejected') {
        const creatorRes = await db.query(
          `SELECT u.nik FROM documents d
          JOIN users u ON u.id = d.created_by
          WHERE d.id = $1`,
          [id]
        )
        if (creatorRes.rows.length) {
          sendNtfyNotification(creatorRes.rows[0].nik, document.title)
        }
      }   


    return res.json({
      success: true,
      message: 'Document signed successfully',
    })
  } catch (err) {
    console.error('===== SIGN DOCUMENT ERROR =====')
    console.error(err)
    console.log("SIGN BODY:", req.body)
    console.log("SIGN PARAMS:", req.params)
    console.log("USER:", req.user)
    return res.status(500).json({
      success: false,
      message: 'Failed to sign document',
    })

  }
}

/* ===============================
 * Sign Bulk (Signature + Text)
 * =============================== */
/* ===============================
 * Sign Bulk (Signature + Text + Reject)
 * =============================== */
export const signBulkDocument = async (req, res) => {
  try {
    const { id } = req.params
    const { elements } = req.body
    const userId = req.user.id

    // 1. Validasi Basic
    if (!elements || !Array.isArray(elements) || elements.length === 0) {
      return res.status(400).json({ success: false, message: 'No elements to save' })
    }

    // Ambil Info Dokumen
    const docResult = await db.query(
      `SELECT id, file_path, status FROM documents WHERE id = $1 LIMIT 1`,
      [id]
    )

    if (!docResult.rows.length) {
      return res.status(404).json({ success: false, message: 'Document not found' })
    }

    const document = docResult.rows[0]

    // Validasi Status Dokumen
    if (!['draft', 'pending', 'in_progress'].includes(document.status)) {
      return res.status(400).json({
        success: false,
        message: `Document cannot be modified (status: ${document.status})`,
      })
    }

    // Validasi Hak Akses Signer
    const signerRes = await db.query(
      `SELECT id, status FROM document_signers WHERE document_id = $1 AND user_id = $2`,
      [id, userId]
    )

    if (!signerRes.rows.length) {
      return res.status(403).json({ success: false, message: 'You are not assigned as signer' })
    }

    // Ambil Data User (Nama & Tanda Tangan)
    const userRes = await db.query(
      `SELECT full_name, sign, sign2, stamp FROM users WHERE id = $1 LIMIT 1`,
      [userId]
    )

    if (!userRes.rows.length) {
      return res.status(400).json({ success: false, message: 'User not found' })
    }

    const { full_name: userFull_Name, sign, sign2, stamp } = userRes.rows[0]

    // 2. Persiapan PDF & Font
    const pdfPath = path.resolve(document.file_path)
    const pdfBytes = await fs.readFile(pdfPath)
    const pdfDoc = await PDFDocument.load(pdfBytes)

    // Embed Font
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold) // Tambah Bold untuk Header Reject

    // Load Gambar Signature jika diperlukan
    const hasSignature = elements.some(el => el.type === 'signature')
    const hasSignature2 = elements.some(el => el.type === 'signature2')

    let signImage = null
    let signImage2 = null

    if (hasSignature && sign) {
      const bytes = await fs.readFile(path.join(process.cwd(), sign))
      signImage = sign.endsWith('.png') ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes)
    }

    if (hasSignature2 && sign2) {
      const bytes2 = await fs.readFile(path.join(process.cwd(), sign2))
      signImage2 = sign2.endsWith('.png') ? await pdfDoc.embedPng(bytes2) : await pdfDoc.embedJpg(bytes2)
    }
    

    // 3. Proses Looping Elements
    const ALLOWED_TYPES = ['signature', 'signature2','stamp', 'name', 'text', 'date', 'reject_stamp']
    const dbLogs = []

    for (const el of elements) {
      if (!ALLOWED_TYPES.includes(el.type)) continue

      const pageIndex = Number(el.page) - 1
      const pdfPage = pdfDoc.getPages()[pageIndex]
      if (!pdfPage) continue

      const { width, height } = pdfPage.getSize()
      const x = el.xRatio * width

      // === A. SIGNATURE 1 ===
      if (el.type === 'signature' && signImage) {
        const sigWidth = el.widthRatio * width
        const sigHeight = (signImage.height / signImage.width) * sigWidth
        const y = height - (el.yRatio * height) - sigHeight

        pdfPage.drawImage(signImage, { x, y, width: sigWidth, height: sigHeight })
        dbLogs.push({ type: 'signature', page: el.page, x, y })
      } 
      
      // === B. SIGNATURE 2 ===
      else if (el.type === 'signature2' && signImage2) {
        const sigWidth = el.widthRatio * width
        const sigHeight = (signImage2.height / signImage2.width) * sigWidth
        const y = height - (el.yRatio * height) - sigHeight

        pdfPage.drawImage(signImage2, { x, y, width: sigWidth, height: sigHeight })
        dbLogs.push({ type: 'signature2', page: el.page, x, y })
      }
      // === C. STAMP ===
      else if (el.type === 'stamp' && stamp) {
        const stampBytes = await fs.readFile(path.join(process.cwd(), stamp))
        const stampImage = stamp.endsWith('.png') ? await pdfDoc.embedPng(stampBytes) : await pdfDoc.embedJpg(stampBytes)
        const stampWidth = el.widthRatio * width
        const stampHeight = (stampImage.height / stampImage.width) * stampWidth
        const y = height - (el.yRatio * height) - stampHeight
        pdfPage.drawImage(stampImage, { x, y, width: stampWidth, height: stampHeight })
        dbLogs.push({ type: 'stamp', page: el.page, x, y })
      }

// === C. REJECT STAMP ===
      else if (el.type === 'reject_stamp') {
        /* ===============================
         * 1. FONT & SIZE SETUP
         * =============================== */
        // Gunakan multiplier 0.75 untuk mendekati tinggi huruf kapital (Cap Height)
        // agar teks tidak terlalu turun.
        const fontRatio = Number(el.fontSize) || 0.02
        const fontSize = fontRatio * width
        const headerFontSize = fontSize * 1.4
        const lineHeight = fontSize * 1.4

        /* ===============================
         * 2. BOX DIMENSION
         * =============================== */
        const boxWidth = el.widthRatio * width
        const paddingX = 6
        const paddingTop = 4 // Sedikit dilonggarkan
        const paddingBottom = 3.5
        const gapAfterHeader = 4
        const gapAfterDivider = 4

        /* ===============================
         * 3. HEADER CALCULATION
         * =============================== */
        const headerText = 'REJECTED'
        const headerTextWidth = helveticaBold.widthOfTextAtSize(headerText, headerFontSize)
        const headerX = x + (boxWidth - headerTextWidth) / 2

        /* ===============================
         * 4. BODY HEIGHT CALCULATION
         * =============================== */
        const bodyLines = (el.content || '').split(/\r?\n/)
        const usableTextWidth = boxWidth - (paddingX * 2)

        const estimatedLines = bodyLines.reduce((total, line) => {
          if (!line.trim()) return total + 1
          const lineWidth = helveticaFont.widthOfTextAtSize(line, fontSize)
          return total + Math.max(1, Math.ceil(lineWidth / usableTextWidth))
        }, 0)

        const bodyHeight = estimatedLines * lineHeight

        /* ===============================
         * 5. TOTAL BOX HEIGHT
         * =============================== */
        // Kita hitung tinggi total.
        // Note: Kita gunakan headerFontSize * 0.8 untuk tinggi visual header
        const boxHeight =
          paddingTop +
          (headerFontSize * 0.8) + 
          gapAfterHeader +
          1 + // divider thickness
          gapAfterDivider +
          bodyHeight +
          paddingBottom

        /* ===============================
         * 6. BOX Y POSITION (PDF COORD)
         * =============================== */
        // PERBAIKAN POSISI:
        // Kadang border frontend (3px) membuat hitungan meleset sedikit.
        // Kita tambah sedikit offset (+2 atau +4) untuk menaikkan stamp agar pas.
        const verticalCorrection = 2 
        
        const rectY = height - (el.yRatio * height) - boxHeight + verticalCorrection

        /* ===============================
         * 7. DRAW BOX
         * =============================== */
        pdfPage.drawRectangle({
          x,
          y: rectY,
          width: boxWidth,
          height: boxHeight,
          borderColor: rgb(1, 0, 0),
          borderWidth: 2,
          // color: ... (HAPUS ini agar transparan)
        })

        /* ===============================
         * 8. DRAW HEADER
         * =============================== */
        // PERBAIKAN: Gunakan * 0.75 agar baseline naik
        const headerY = rectY + boxHeight - paddingTop - (headerFontSize * 0.75)

        pdfPage.drawText(headerText, {
          x: headerX,
          y: headerY,
          size: headerFontSize,
          font: helveticaBold,
          color: rgb(1, 0, 0),
        })

        /* ===============================
         * 9. DRAW DIVIDER
         * =============================== */
        // Divider ditaruh di bawah visual header
        const dividerY = headerY - (headerFontSize * 0.25) - gapAfterHeader

        pdfPage.drawLine({
          start: { x: x + paddingX, y: dividerY },
          end: { x: x + boxWidth - paddingX, y: dividerY },
          thickness: 1,
          color: rgb(1, 0, 0),
        })

        /* ===============================
         * 10. DRAW BODY TEXT
         * =============================== */
        // Body dimulai di bawah divider
        // PERBAIKAN: Gunakan * 0.75 untuk baris pertama body
        const bodyStartY = dividerY - gapAfterDivider - (fontSize * 0.75)

        pdfPage.drawText(el.content || '', {
          x: x + paddingX,
          y: bodyStartY,
          size: fontSize,
          font: helveticaFont,
          color: rgb(1, 0, 0),
          lineHeight: lineHeight,
          maxWidth: usableTextWidth,
        })

        dbLogs.push({
          type: 'reject_stamp',
          page: el.page,
          x,
          y: rectY,
          content: el.content,
        })
      }


      // === D. TEXT / NAME / DATE ===
      else if (['name', 'date', 'text'].includes(el.type)) {
        // PERBAIKAN: Gunakan rasio dikali lebar halaman PDF
        const fontRatio = Number(el.fontSize) || 0.02
        const fontSize = fontRatio * width

        const y = height - (el.yRatio * height) - fontSize
        const content = el.type === 'name' ? userFull_Name : el.content || ''

        pdfPage.drawText(content, {
          x,
          y,
          size: fontSize, // Ukuran font sekarang presisi sesuai rasio layar
          font: helveticaFont,
          color: rgb(0, 0, 0),
        })

        dbLogs.push({ type: el.type, page: el.page, x, y, content })
      }
    }

    // 4. Simpan File PDF
    const signedPdf = await pdfDoc.save()
    await fs.writeFile(pdfPath, signedPdf)

    // 5. Update Database

    // A. Jika ada reject stamp, mungkin status dokumen mau diubah jadi 'rejected'? 
    // Atau tetap 'signed' tapi ada catatan?
    // Sesuai kode lama Anda: Status signer jadi 'signed'
    await db.query(
      `UPDATE document_signers SET status = 'signed', signed_at = NOW() WHERE document_id = $1 AND user_id = $2`,
      [id, userId]
    )

    // B. Insert Log
    for (const log of dbLogs) {
      await db.query(
        `INSERT INTO document_signatures (document_id, user_id, page, x, y, signed_by) VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, userId, log.page, log.x, log.y, userId]
      )
    }

    // C. Update Status Dokumen
    // Cek apakah ada yang masih pending
// ... code sebelumnya ...

    // C. Cek Status Seluruh Dokumen
    const pendingRes = await db.query(
      `SELECT COUNT(*) AS pending_count FROM document_signers WHERE document_id = $1 AND status = 'pending'`,
      [id]
    )

    const isCompleted = Number(pendingRes.rows[0].pending_count) === 0
    
    // --- LOGIKA PENENTUAN STATUS DOKUMEN ---
    // Cek apakah di antara elemen yang dikirim ada tipe 'reject_stamp'
    const isRejected = elements.some(el => el.type === 'reject_stamp')

    let newStatus = 'in_progress'

    if (isRejected) {
        newStatus = 'rejected' // <--- JIKA ADA STAMP REJECT, STATUS JADI REJECTED
    } else if (isCompleted) {
        newStatus = 'signed'
    }

    await db.query(`UPDATE documents SET status = $1 WHERE id = $2`, [newStatus, id])
    
    // ... code response ...

    return res.json({
      success: true,
      message: 'Document saved successfully',
      status: newStatus
    })

  } catch (err) {
    console.error('===== SIGN BULK ERROR =====')
    console.error(err)
    return res.status(500).json({
      success: false,
      message: 'Failed to save document changes',
    })
  }
}