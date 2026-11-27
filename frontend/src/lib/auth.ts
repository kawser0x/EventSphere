import { betterAuth } from "better-auth";
import { createPool } from "mysql2/promise";

export const auth = betterAuth({
  appName: "EventSphere",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: createPool({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    database: process.env.DB_NAME ?? "eventsphere",
    user: process.env.DB_USER ?? "eventsphere",
    password: process.env.DB_PASS ?? "",
    timezone: "Z",
    connectionLimit: 5,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
  },
});
