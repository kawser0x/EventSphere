import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { accountReturnPath } from "@/features/auth/event-return";
import { googleSignInEnabled } from "@/lib/auth";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Create an account | EventSphere" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { google, returnTo } = await searchParams;
  const destination = accountReturnPath(returnTo);
  if (await getSession()) redirect(destination ?? "/dashboard");

  return <AuthForm mode="register" googleEnabled={googleSignInEnabled} googleFailed={google === "failed"} returnTo={destination} />;
}
