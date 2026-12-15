import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL ?? "mysql://root:@127.0.0.1:3306/corael_music";

const globalForDb = globalThis as unknown as {
  __coraelPool?: mysql.Pool;
};

export const pool =
  globalForDb.__coraelPool ??
  mysql.createPool({
    uri: connectionString,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__coraelPool = pool;
}

export const db = drizzle(pool, { schema, mode: "default" });
