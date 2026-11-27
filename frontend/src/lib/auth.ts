import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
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
  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          if (context?.path !== "/sign-up/email") return;

          const role = context.body?.signupRole ?? "user";
          if (role !== "user" && role !== "organizer") {
            throw new APIError("BAD_REQUEST", { message: "Choose a customer or organizer account." });
          }

          return { data: { ...user, role } };
        },
      },
    },
  },
  plugins: [admin({ roles: { user: userAc, organizer: userAc, admin: adminAc } })],
});
