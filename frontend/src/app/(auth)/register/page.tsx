import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { accountReturnPath } from "@/features/auth/event-return";
import { googleSignInEnabled } from "@/lib/auth";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Create an account | EventSphere" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { google, error, returnTo, role } = await searchParams;
  const destination = accountReturnPath(returnTo);
  const session = await getSession();
  if (session) redirect(accountReturnPath(destination, session.user.role ?? "user") ?? "/dashboard");

  return <AuthForm mode="register" googleEnabled={googleSignInEnabled} googleFailed={google === "failed"}
    googleAccountUnlinked={role === "organizer" && google === "failed" && error === "account_not_linked"}
    initialAccountType={role === "organizer" ? "organizer" : "user"} returnTo={destination} />;
}
