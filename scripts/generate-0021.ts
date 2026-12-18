/**
 * Writes drizzle/migrations/0022_sync_check_fixes.sql and docs/0021-sync-check-decisions.md from
 * src/lib/sync-fixes-0021.json. Run: npx tsx --tsconfig tsconfig.json scripts/generate-0021.ts
 */
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDecisionDoc0021, buildMigration0021 } from "../src/lib/migration-0021";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
writeFileSync(resolve(root, "drizzle/migrations/0022_sync_check_fixes.sql"), buildMigration0021());
writeFileSync(resolve(root, "docs/0021-sync-check-decisions.md"), buildDecisionDoc0021());
console.log("0021 written");
