import { pool } from '../config/db.js';

/**
 * Lists all tracked products along with run counts and latest run metadata.
 * @returns {Promise<Array<object>>}
 */
export async function listProductsWithStats() {
  const [rows] = await pool.query(
    `SELECT
       p.id,
       p.asin,
       p.marketplace,
       p.created_at AS createdAt,
       p.updated_at AS updatedAt,
       COUNT(r.id) AS runCount,
       MAX(r.version) AS latestVersion,
       MAX(r.created_at) AS lastRunAt,
       (
         SELECT r2.id
         FROM optimization_runs r2
         WHERE r2.product_id = p.id
         ORDER BY r2.version DESC
         LIMIT 1
       ) AS latestRunId,
       (
         SELECT r2.optimized_title
         FROM optimization_runs r2
         WHERE r2.product_id = p.id
         ORDER BY r2.version DESC
         LIMIT 1
       ) AS latestTitle,
       (
         SELECT r2.fetch_source
         FROM optimization_runs r2
         WHERE r2.product_id = p.id
         ORDER BY r2.version DESC
         LIMIT 1
       ) AS latestFetchSource
     FROM products p
     LEFT JOIN optimization_runs r ON r.product_id = p.id
     GROUP BY p.id
     HAVING runCount > 0
     ORDER BY lastRunAt DESC, p.id DESC`
  );

  return rows.map((row) => ({
    id: row.id,
    asin: row.asin,
    marketplace: row.marketplace,
    runCount: Number(row.runCount),
    latestVersion: row.latestVersion ? Number(row.latestVersion) : 0,
    lastRunAt: row.lastRunAt,
    latestRunId: row.latestRunId,
    latestTitle: row.latestTitle,
    latestFetchSource: row.latestFetchSource,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}
