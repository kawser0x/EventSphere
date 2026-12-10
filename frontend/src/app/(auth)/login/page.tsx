import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { accountReturnPath } from "@/features/auth/event-return";
import { googleSignInEnabled } from "@/lib/auth";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Sign in | EventSphere" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { google, error, returnTo, role } = await searchParams;
  const destination = accountReturnPath(returnTo);
  const session = await getSession();
  if (session) redirect(accountReturnPath(destination, session.user.role ?? "user") ?? "/dashboard");

  return <AuthForm mode="login" googleEnabled={googleSignInEnabled} googleFailed={google === "failed"}
    googleAccountUnlinked={role === "organizer" && google === "failed" && error === "account_not_linked"}
    initialAccountType={role === "organizer" ? "organizer" : "user"} returnTo={destination} />;
}
