import { resolve, dirname } from "node:path";
import { mkdirSync } from "node:fs";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";
import { seedDatabase } from "./seed-core";

/**
 * Two storage modes keep the project both local-first and deploy friendly:
 *
 *  - File mode (DATABASE_URL points at a file): a persistent local SQLite
 *    database, used for development, tests and CI. Set up with `npm run setup`.
 *  - Ephemeral mode (no DATABASE_URL, e.g. a Vercel deploy): an in-memory
 *    SQLite database that is migrated and seeded on startup. The seeded demo
 *    is fully browsable; changes live for the lifetime of the instance only.
 */
const RAW_URL = process.env.DATABASE_URL ?? "";

/**
 * Use the ephemeral in-memory database when explicitly requested, or on a
 * serverless host that has no database configured (such as a Vercel demo).
 * Everywhere else (local dev, CLI scripts, tests, CI) defaults to a persistent
 * file so the same data is shared across `setup`, `dev` and `start`.
 */
export function isEphemeral(): boolean {
  if (RAW_URL === ":memory:" || RAW_URL === "file::memory:") return true;
  if (process.env.DEMO_EPHEMERAL === "1") return true;
  if (!RAW_URL && (process.env.VERCEL || process.env.NETLIFY)) return true;
  return false;
}

export function resolveDbPath(url = RAW_URL || "file:./dev.db"): string {
  const raw = url.startsWith("file:") ? url.slice("file:".length) : url;
  return resolve(process.cwd(), raw);
}

type AppDb = BetterSQLite3Database<typeof schema>;

function createInstance(): { sqlite: Database.Database; db: AppDb } {
  if (isEphemeral()) {
    const sqlite = new Database(":memory:");
    sqlite.pragma("foreign_keys = ON");
    const db = drizzle(sqlite, { schema });
    // Build the schema and load the demo workspace so the deploy is usable
    // immediately with no external database and no setup step.
    migrate(db, { migrationsFolder: resolve(process.cwd(), "drizzle") });
    seedDatabase(db);
    return { sqlite, db };
  }

  const path = resolveDbPath();
  mkdirSync(dirname(path), { recursive: true });
  const sqlite = new Database(path);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return { sqlite, db: drizzle(sqlite, { schema }) };
}

const globalForDb = globalThis as unknown as {
  __rrcc?: { sqlite: Database.Database; db: AppDb };
};

const instance = globalForDb.__rrcc ?? createInstance();
if (process.env.NODE_ENV !== "production") {
  globalForDb.__rrcc = instance;
}

export const connection = instance.sqlite;
export const db = instance.db;
export type Db = typeof db;
export { schema };
