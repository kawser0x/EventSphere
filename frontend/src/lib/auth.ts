import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getOAuthState } from "better-auth/api";
import { admin, jwt } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { createPool } from "mysql2/promise";
import { isValidNewPassword, minimumPasswordLength, passwordRequirements } from "../features/auth/password-policy";

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
const google = googleClientId && googleClientSecret ? { clientId: googleClientId, clientSecret: googleClientSecret } : undefined;
const database = createPool({
  host: process.env.DB_HOST ?? "127.0.0.1",
  port: Number(process.env.DB_PORT ?? 3306),
  database: process.env.DB_NAME ?? "eventsphere",
  user: process.env.DB_USER ?? "eventsphere",
  password: process.env.DB_PASS ?? "",
  timezone: "Z",
  connectionLimit: 5,
});

database.on("connection", (connection) => {
  connection.query("SET SESSION time_zone = '+00:00'");
});

export const googleSignInEnabled = Boolean(google);

export const auth = betterAuth({
  appName: "EventSphere",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: minimumPasswordLength,
  },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      const password = context.path === "/sign-up/email" ? context.body?.password
        : context.path === "/change-password" || context.path === "/reset-password" ? context.body?.newPassword : undefined;
      if (typeof password === "string" && !isValidNewPassword(password)) {
        throw new APIError("BAD_REQUEST", { message: passwordRequirements });
      }
    }),
  },
  socialProviders: google ? { google } : undefined,
  account: { accountLinking: { enabled: true, disableImplicitLinking: true } },
  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          let requestedRole: unknown;
          if (context?.path === "/sign-up/email") {
            requestedRole = context.body?.signupRole;
          } else if (context?.path === "/callback/:id" && context.params?.id === "google") {
            requestedRole = (await getOAuthState<{ signupRole?: unknown }>())?.signupRole;
          } else {
            return;
          }
          const role = requestedRole ?? "user";
          if (role !== "user" && role !== "organizer") {
            throw new APIError("BAD_REQUEST", { message: "Choose a customer or organizer account." });
          }

          return { data: { ...user, role } };
        },
      },
    },
  },
  plugins: [
    admin({ roles: { user: userAc, organizer: userAc, admin: adminAc } }),
    jwt({
      jwks: { keyPairConfig: { alg: "RS256" } },
      jwt: {
        issuer: process.env.BETTER_AUTH_URL,
        audience: process.env.JWT_AUDIENCE ?? "eventsphere-api",
        expirationTime: "5m",
        definePayload: ({ user, session }) => ({ role: user.role ?? "user", sid: session.id }),
      },
      disableSettingJwtHeader: true,
    }),
  ],
});
