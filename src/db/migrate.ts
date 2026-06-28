/**
 * Applies committed SQL migrations to the local SQLite database.
 * Safe to run repeatedly; Drizzle tracks which migrations have been applied.
 */
import { resolve } from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db, resolveDbPath } from "./client";

function run() {
  const migrationsFolder = resolve(process.cwd(), "drizzle");
  migrate(db, { migrationsFolder });
  console.log(`Migrations applied to ${resolveDbPath()}`);
}

run();
