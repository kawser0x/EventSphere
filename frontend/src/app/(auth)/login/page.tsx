import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Sign in | EventSphere" };

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");

  return <AuthForm mode="login" />;
}
