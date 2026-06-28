import { resolve } from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db } from "./client";
import { seedDatabase } from "./seed-core";

migrate(db, { migrationsFolder: resolve(process.cwd(), "drizzle") });
const { releaseCount } = seedDatabase(db);
console.log(`Database reset and reseeded with ${releaseCount} releases.`);
