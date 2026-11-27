import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { googleSignInEnabled } from "@/lib/auth";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Create an account | EventSphere" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  if (await getSession()) redirect("/dashboard");

  const { google } = await searchParams;

  return <AuthForm mode="register" googleEnabled={googleSignInEnabled} googleFailed={google === "failed"} />;
}
