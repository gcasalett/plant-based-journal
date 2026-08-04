import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import path from 'path';
import fs from 'fs';
import * as schema from './schema';

const dbPath = process.env.DATABASE_URL || path.join(__dirname, '../../../../data/db.sqlite');

// Ensure database directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

console.log(`[Database] Initializing SQLite database at: ${dbPath}`);

// Format path for LibSQL (replace backslashes and prefix with file:)
const formattedPath = path.resolve(dbPath).replace(/\\/g, '/');
const dbUrl = `file:${formattedPath}`;

console.log(`[Database] Connecting via LibSQL to: ${dbUrl}`);
const client = createClient({
  url: dbUrl,
});

export const db = drizzle(client, { schema });

// Run migrations programmatically on start
export async function runMigrations() {
  const migrationsFolder = path.join(__dirname, 'migrations');
  console.log(`[Database] Running migrations from: ${migrationsFolder}`);
  try {
    // Enable WAL mode
    await client.execute('PRAGMA journal_mode = WAL;');
    const val = await client.execute('PRAGMA journal_mode;');
    console.log(`[Database] SQLite Database journal mode set to: ${val.rows[0]?.[0] || 'unknown'}`);

    await migrate(db, { migrationsFolder });
    console.log('[Database] Migrations applied successfully.');
  } catch (error) {
    console.error('[Database] Failed to apply migrations:', error);
    throw error;
  }
}
