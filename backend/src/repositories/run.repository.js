import { pool } from '../config/db.js';

function parseJsonColumn(value, fallback = []) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
}

function mapRunRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    productId: row.product_id,
    asin: row.asin,
    marketplace: row.marketplace,
    version: Number(row.version),
    fetchSource: row.fetch_source,
    original: {
      title: row.original_title,
      bullets: parseJsonColumn(row.original_bullets, []),
      description: row.original_description,
    },
    optimized: {
      title: row.optimized_title,
      itemHighlights: row.item_highlights,
      bullets: parseJsonColumn(row.optimized_bullets, []),
      description: row.optimized_description,
      keywords: parseJsonColumn(row.keywords, []),
    },
    warnings: parseJsonColumn(row.warnings, []),
    modelName: row.model_name,
    promptVersion: row.prompt_version,
    previousRunId: row.previous_run_id ?? null,
    createdAt: row.created_at,
  };
}

/**
 * Atomically ensures the product exists, locks its row, increments version, and inserts the run.
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function createVersionedRun(payload) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(
      `INSERT INTO products (asin, marketplace)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
      [payload.asin, payload.marketplace]
    );

    const [productRows] = await connection.query(
      `SELECT id, asin, marketplace
       FROM products
       WHERE asin = ? AND marketplace = ?
       FOR UPDATE`,
      [payload.asin, payload.marketplace]
    );

    const product = productRows[0];

    const [versionRows] = await connection.query(
      `SELECT COALESCE(MAX(version), 0) AS max_version
       FROM optimization_runs
       WHERE product_id = ?`,
      [product.id]
    );

    const nextVersion = Number(versionRows[0].max_version) + 1;

    const [insertResult] = await connection.query(
      `INSERT INTO optimization_runs (
         product_id,
         version,
         fetch_source,
         original_title,
         original_bullets,
         original_description,
         optimized_title,
         item_highlights,
         optimized_bullets,
         optimized_description,
         keywords,
         warnings,
         model_name,
         prompt_version
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id,
        nextVersion,
        payload.fetchSource,
        payload.originalTitle,
        JSON.stringify(payload.originalBullets),
        payload.originalDescription ?? null,
        payload.optimizedTitle,
        payload.itemHighlights,
        JSON.stringify(payload.optimizedBullets),
        payload.optimizedDescription,
        JSON.stringify(payload.keywords),
        JSON.stringify(payload.warnings),
        payload.modelName,
        payload.promptVersion,
      ]
    );

    await connection.commit();

    return findRunById(insertResult.insertId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Fetches a single optimization run by ID along with product info and previous version ID.
 * @param {number} id
 * @returns {Promise<object|null>}
 */
export async function findRunById(id) {
  const [rows] = await pool.query(
    `SELECT
       r.*,
       p.asin,
       p.marketplace,
       (
         SELECT prev.id
         FROM optimization_runs prev
         WHERE prev.product_id = r.product_id AND prev.version = r.version - 1
         LIMIT 1
       ) AS previous_run_id
     FROM optimization_runs r
     INNER JOIN products p ON p.id = r.product_id
     WHERE r.id = ?
     LIMIT 1`,
    [id]
  );

  return mapRunRow(rows[0]);
}

/**
 * Lists optimization runs for an ASIN (optionally filtered by marketplace), newest first.
 * @param {string} asin
 * @param {string} [marketplace]
 * @returns {Promise<Array<object>>}
 */
export async function listRunsByAsin(asin, marketplace) {
  const params = [asin];
  let whereClause = 'WHERE p.asin = ?';

  if (marketplace) {
    whereClause += ' AND p.marketplace = ?';
    params.push(marketplace);
  }

  const [rows] = await pool.query(
    `SELECT
       r.*,
       p.asin,
       p.marketplace,
       (
         SELECT prev.id
         FROM optimization_runs prev
         WHERE prev.product_id = r.product_id AND prev.version = r.version - 1
         LIMIT 1
       ) AS previous_run_id
     FROM optimization_runs r
     INNER JOIN products p ON p.id = r.product_id
     ${whereClause}
     ORDER BY r.created_at DESC, r.version DESC`,
    params
  );

  return rows.map(mapRunRow);
}
