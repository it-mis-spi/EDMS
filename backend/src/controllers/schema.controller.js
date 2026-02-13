// src/controllers/schema.controller.js
import db from '../config/db.js';

export const getSchemas = async (req, res) => {
  try {
    const { rows: schemas } = await db.query(`
      SELECT id, name
      FROM signing_schemas
      ORDER BY name
    `);

    // Ambil signers untuk setiap schema
    for (const schema of schemas) {
      const { rows: signers } = await db.query(`
        SELECT 
          u.id AS user_id,
          u.name,
          ss.sign_order AS "order"
        FROM signing_schema_signers ss
        JOIN users u ON u.id = ss.user_id
        WHERE ss.schema_id = $1
        ORDER BY ss.sign_order ASC
      `, [schema.id]);

      schema.signers = signers;
    }

    res.json({
      success: true,
      data: schemas
    });
  } catch (err) {
    console.error('GET SCHEMAS ERROR:', err);
    res.status(500).json({
      success: false,
      message: 'Gagal memuat schema'
    });
  }
};

export const createSchema = async (req, res) => {
  const { id, name, signers } = req.body;

  if (!id || !name || !Array.isArray(signers) || signers.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'ID, nama schema, dan minimal 1 signer wajib diisi'
    });
  }

  try {
    await db.query('BEGIN');

    // Insert schema
    await db.query(
      `INSERT INTO signing_schemas (id, name) VALUES ($1, $2)`,
      [id, name]
    );

    // Insert signers
    for (const signer of signers) {
      await db.query(
        `INSERT INTO signing_schema_signers (schema_id, user_id, sign_order)
         VALUES ($1, $2, $3)`,
        [id, signer.user_id, signer.order]
      );
    }

    await db.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Schema berhasil dibuat'
    });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('CREATE SCHEMA ERROR:', err);
    res.status(400).json({
      success: false,
      message: err.message.includes('duplicate key') 
        ? 'ID schema sudah ada' 
        : 'Gagal membuat schema'
    });
  }
};

export const updateSchema = async (req, res) => {
  const { id } = req.params;
  const { name, signers } = req.body;

  if (!name || !Array.isArray(signers) || signers.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Nama schema dan minimal 1 signer wajib diisi'
    });
  }

  try {
    await db.query('BEGIN');

    // Update nama schema
    const { rowCount } = await db.query(
      `UPDATE signing_schemas SET name = $1, updated_at = NOW() WHERE id = $2`,
      [name, id]
    );

    if (rowCount === 0) {
      throw new Error('Schema tidak ditemukan');
    }

    // Hapus signers lama
    await db.query(`DELETE FROM signing_schema_signers WHERE schema_id = $1`, [id]);

    // Insert signers baru
    for (const signer of signers) {
      await db.query(
        `INSERT INTO signing_schema_signers (schema_id, user_id, sign_order)
         VALUES ($1, $2, $3)`,
        [id, signer.user_id, signer.order]
      );
    }

    await db.query('COMMIT');

    res.json({
      success: true,
      message: 'Schema berhasil diperbarui'
    });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('UPDATE SCHEMA ERROR:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

export const deleteSchema = async (req, res) => {
  const { id } = req.params;

  try {
    const { rowCount } = await db.query(
      `DELETE FROM signing_schemas WHERE id = $1`,
      [id]
    );

    if (rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Schema tidak ditemukan'
      });
    }

    res.json({
      success: true,
      message: 'Schema berhasil dihapus'
    });
  } catch (err) {
    console.error('DELETE SCHEMA ERROR:', err);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus schema'
    });
  }
};