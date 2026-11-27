import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { googleSignInEnabled } from "@/lib/auth";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Sign in | EventSphere" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getSession()) redirect("/dashboard");

  const { google } = await searchParams;

  return <AuthForm mode="login" googleEnabled={googleSignInEnabled} googleFailed={google === "failed"} />;
}
