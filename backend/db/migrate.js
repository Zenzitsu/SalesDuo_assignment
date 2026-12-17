import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, 'migrations');

async function createConnectionWithDatabase() {
  try {
    return await mysql.createConnection({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      multipleStatements: true,
    });
  } catch (err) {
    if (err.code === 'ER_BAD_DB_ERROR') {
      const bootstrap = await mysql.createConnection({
        host: env.DB_HOST,
        port: env.DB_PORT,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
      });
      try {
        const safeDbName = env.DB_NAME.replace(/`/g, '``');
        await bootstrap.query(
          `CREATE DATABASE IF NOT EXISTS \`${safeDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
        console.log(`Created database: ${env.DB_NAME}`);
      } finally {
        await bootstrap.end();
      }

      return mysql.createConnection({
        host: env.DB_HOST,
        port: env.DB_PORT,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_NAME,
        multipleStatements: true,
      });
    }
    throw err;
  }
}

async function runMigrations() {
  console.log(`Connecting to MySQL at ${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}...`);
  const connection = await createConnectionWithDatabase();

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const [appliedRows] = await connection.query('SELECT filename FROM schema_migrations');
    const applied = new Set(appliedRows.map((row) => row.filename));

    const files = (await fs.readdir(migrationsDir))
      .filter((name) => name.endsWith('.sql'))
      .sort();

    for (const file of files) {
      if (applied.has(file)) {
        console.log(`Skipping already applied migration: ${file}`);
        continue;
      }

      const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
      console.log(`Applying migration: ${file}`);
      await connection.query(sql);
      await connection.query('INSERT INTO schema_migrations (filename) VALUES (?)', [file]);
      console.log(`Applied migration: ${file}`);
    }

    console.log('All migrations complete.');
  } finally {
    await connection.end();
  }
}

runMigrations().catch((err) => {
  const detail =
    err?.message ||
    (Array.isArray(err?.errors)
      ? err.errors.map((e) => `${e.code || 'ERR'}: ${e.message || e}`).join('; ')
      : String(err));
  console.error(`Migration failed (${err?.code || 'UNKNOWN'}): ${detail}`);
  process.exit(1);
});
