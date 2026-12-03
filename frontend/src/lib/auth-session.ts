import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

export const dashboardNames = {
  user: "Customer dashboard",
  organizer: "Organizer dashboard",
  admin: "Admin dashboard",
} as const;

export type AccountRole = keyof typeof dashboardNames;

export function isAccountRole(value: string): value is AccountRole {
  return Object.hasOwn(dashboardNames, value);
}

export function isAccountSuspended(user: { banned?: boolean | null; banExpires?: Date | string | null }) {
  return Boolean(user.banned && (!user.banExpires || new Date(user.banExpires).getTime() > Date.now()));
}

export const getSession = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session && isAccountSuspended(session.user)) {
    return null;
  }

  return session;
});

export async function requireDashboardSession() {
  const session = await getSession();
  if (!session) redirect("/login");

  const role = session.user.role ?? "user";
  if (!isAccountRole(role)) notFound();

  return { session, role };
}
