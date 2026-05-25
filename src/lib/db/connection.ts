import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { runMigrations } from "@/lib/db/migrate";
import { readServerEnv } from "@/lib/env";

let cached: Database.Database | null = null;

export function getDatabase() {
  if (cached) return cached;

  const env = readServerEnv();
  const sqliteDir = join(env.dataDir, "sqlite");
  mkdirSync(sqliteDir, { recursive: true });

  cached = new Database(join(sqliteDir, "diagram-service.db"));
  runMigrations(cached);
  return cached;
}
