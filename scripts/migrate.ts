import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { db } from "../src/lib/db";
import { migrate } from "drizzle-orm/postgres-js/migrator";
migrate(drizzle(db), { migrationsFolder: "drizzle" }).finally(() => db.end());
