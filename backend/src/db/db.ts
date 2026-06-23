import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import * as dotenv from "dotenv";

dotenv.config();

const connectionString = process.env.DATABASE_URL;

let pool: Pool | null = null;
let db: ReturnType<typeof drizzle<typeof schema>> | null = null;
export let isDbConnected = false;

if (connectionString) {
  try {
    pool = new Pool({
      connectionString,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : undefined,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    // Prevent unhandled error events from crashing the process
    pool.on("error", (err) => {
      console.warn("⚠️ Database pool connection error:", err.message);
      isDbConnected = false;
    });

    db = drizzle(pool, { schema });

    // Test connection asynchronously
    pool.query("SELECT 1")
      .then(() => {
        isDbConnected = true;
        console.log("⚡ Supabase PostgreSQL connected successfully.");
      })
      .catch((err) => {
        isDbConnected = false;
        console.warn("⚠️ Supabase PostgreSQL connection failed. Falling back to In-Memory mode.", err.message);
      });
  } catch (err: any) {
    isDbConnected = false;
    console.warn("⚠️ Failed to initialize Pool. Falling back to In-Memory mode.", err.message);
  }
} else {
  console.warn("⚠️ No DATABASE_URL found in environment variables. Running in In-Memory fallback mode.");
}

export { db, pool };
