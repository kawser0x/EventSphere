"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

const fieldStyles = "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-base text-forest outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest";

export function AuthForm({
  mode,
  googleEnabled = false,
  googleFailed = false,
}: {
  mode: "login" | "register";
  googleEnabled?: boolean;
  googleFailed?: boolean;
}) {
  const registering = mode === "register";
  const router = useRouter();
  const [error, setError] = useState(googleFailed ? "Google sign-in couldn’t be completed. Please try again." : "");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    setError("");
    setPending(true);

    try {
      const registration = {
        name: String(fields.get("name") ?? "").trim(),
        email,
        password,
        signupRole: String(fields.get("signupRole") ?? "user"),
      };
      const result = registering ? await authClient.signUp.email(registration) : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(result.error.message || "We couldn’t complete your request. Please try again.");
        setPending(false);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("We couldn’t reach the sign-in service. Please try again.");
      setPending(false);
    }
  }

  async function signInWithGoogle() {
    setError("");
    setPending(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/login?google=failed",
      });

      if (result.error) throw new Error(result.error.message);
    } catch {
      setError("Google sign-in couldn’t be started. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto my-10 w-[calc(100%-2.5rem)] max-w-md rounded-[1.65rem] border border-line bg-white p-6 sm:my-16 sm:p-8">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {registering ? "Create an account" : "Sign in"}
      </h1>

      <form method="post" onSubmit={submit} className="mt-7 space-y-4">
        {registering && (
          <>
            <label className="block text-sm font-semibold">
              Full name
              <input name="name" autoComplete="name" required maxLength={100} className={fieldStyles} />
            </label>
            <label className="block text-sm font-semibold">
              Account type
              <select name="signupRole" defaultValue="user" className={fieldStyles}>
                <option value="user">Customer</option>
                <option value="organizer">Organizer</option>
              </select>
            </label>
          </>
        )}
        <label className="block text-sm font-semibold">
          Email address
          <input name="email" type="email" autoComplete="email" required maxLength={254} className={fieldStyles} />
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input
            name="password"
            type="password"
            autoComplete={registering ? "new-password" : "current-password"}
            required
            minLength={registering ? 12 : undefined}
            maxLength={128}
            aria-describedby={registering ? "password-hint" : undefined}
            className={fieldStyles}
          />
        </label>
        {registering && <p id="password-hint" className="text-sm text-moss">Use at least 12 characters.</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="w-full cursor-pointer rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-cream outline-offset-4 hover:bg-deep-forest focus-visible:outline-2 focus-visible:outline-forest disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? "Please wait…" : registering ? "Create account" : "Sign in"}
        </button>
      </form>

      {googleEnabled && (
        <button
          type="button"
          disabled={pending}
          onClick={signInWithGoogle}
          className="mt-3 w-full cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-forest outline-offset-4 hover:border-forest/50 focus-visible:outline-2 disabled:cursor-wait disabled:opacity-70"
        >
          Continue with Google
        </button>
      )}

      <p className="mt-6 border-t border-line pt-5 text-sm text-moss">
        {registering ? "Already have an account? " : "New to EventSphere? "}
        <Link href={registering ? "/login" : "/register"} className="font-semibold text-forest underline underline-offset-4">
          {registering ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
