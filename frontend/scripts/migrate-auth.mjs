import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createConnection } from "mysql2/promise";

const envFiles = [".env", ".env.local"];
const localSettings = Object.assign({}, ...envFiles.filter(existsSync).map((file) => parseEnv(readFileSync(file, "utf8"))));
const env = { ...localSettings, ...process.env };
const migration = spawnSync(process.execPath, [
  "node_modules/auth/dist/index.mjs", "migrate", "--config", "src/lib/auth.ts", "--yes",
], { env, stdio: "inherit" });

if (migration.error) throw migration.error;
if (migration.status !== 0) process.exit(migration.status ?? 1);

const database = await createConnection({
  host: env.DB_HOST ?? "127.0.0.1",
  port: Number(env.DB_PORT ?? 3306),
  database: env.DB_NAME ?? "eventsphere",
  user: env.DB_USER ?? "eventsphere",
  password: env.DB_PASS ?? "",
  timezone: "Z",
});

try {
  // Older MariaDB versions add implicit zero defaults to TIMESTAMP columns without explicit NULL.
  const optionalTimestamps = [
    ["account", "accessTokenExpiresAt"],
    ["account", "refreshTokenExpiresAt"],
    ["user", "banExpires"],
    ["jwks", "expiresAt"],
  ];

  for (const [table, column] of optionalTimestamps) {
    const [fields] = await database.execute(
      "SELECT IS_NULLABLE, COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
      [table, column],
    );
    const field = fields[0];
    if (!field || field.COLUMN_TYPE.toLowerCase() !== "timestamp(3)") {
      throw new Error(`Unexpected authentication timestamp definition for ${table}.${column}`);
    }

    if (field.IS_NULLABLE === "NO") {
      await database.query("ALTER TABLE ?? MODIFY COLUMN ?? TIMESTAMP(3) NULL DEFAULT NULL", [table, column]);
    }

    await database.query("UPDATE ?? SET ?? = NULL WHERE CAST(?? AS CHAR) LIKE '0000-00-00%'", [table, column, column]);
  }

  console.log("Authentication timestamps are ready.");
} finally {
  await database.end();
}
