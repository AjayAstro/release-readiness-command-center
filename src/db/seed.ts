import { db } from "./client";
import { seedDatabase } from "./seed-core";

const { releaseCount } = seedDatabase(db);
console.log(`Seeded demo workspace with ${releaseCount} releases.`);
