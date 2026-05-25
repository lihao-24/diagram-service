import type Database from "better-sqlite3";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const schemaPath = join(process.cwd(), "src/lib/db/schema.sql");

export function runMigrations(db: Database.Database) {
  db.pragma("foreign_keys = ON");
  db.exec(readFileSync(schemaPath, "utf8"));
}
