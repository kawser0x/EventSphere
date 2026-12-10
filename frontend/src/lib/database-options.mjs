import { readFileSync } from "node:fs";

/** @param {NodeJS.ProcessEnv} env */
export function databaseOptions(env) {
  const caFile = env.DB_SSL_CA_FILE;

  return {
    host: env.DB_HOST ?? "127.0.0.1",
    port: Number(env.DB_PORT ?? 3306),
    database: env.DB_NAME ?? "eventsphere",
    user: env.DB_USER ?? "eventsphere",
    password: env.DB_PASS ?? "",
    timezone: "Z",
    ssl: caFile ? {
      ca: readFileSync(caFile, "utf8"),
      rejectUnauthorized: true,
      verifyIdentity: true,
    } : undefined,
  };
}
