import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { bookingReturnPath } from "@/features/auth/event-return";
import { googleSignInEnabled } from "@/lib/auth";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Sign in | EventSphere" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { google, returnTo } = await searchParams;
  const destination = bookingReturnPath(returnTo);
  if (await getSession()) redirect(destination ?? "/dashboard");

  return <AuthForm mode="login" googleEnabled={googleSignInEnabled} googleFailed={google === "failed"} returnTo={destination} />;
}
