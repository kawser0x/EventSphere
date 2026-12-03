"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

const fieldStyles = "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-base text-forest outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest";

export function AuthForm({
  mode,
  googleEnabled,
  googleFailed = false,
  returnTo,
}: {
  mode: "login" | "register";
  googleEnabled: boolean;
  googleFailed?: boolean;
  returnTo?: string;
}) {
  const registering = mode === "register";
  const destination = returnTo ?? "/dashboard";
  const returnQuery = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
  const router = useRouter();
  const [error, setError] = useState(googleFailed ? "Google sign-in couldn’t be completed. Please try again." : "");
  const [pending, setPending] = useState(false);
  const googleHelp = !googleEnabled
    ? "Google sign-in is unavailable right now."
    : registering ? "Google creates a customer account. To register as an organizer, use email." : undefined;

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

      router.replace(destination);
      router.refresh();
    } catch {
      setError("We couldn’t reach the sign-in service. Please try again.");
      setPending(false);
    }
  }

  async function signInWithGoogle() {
    if (!googleEnabled || pending) return;

    setError("");
    setPending(true);

    try {
      const failureParams = new URLSearchParams({ google: "failed" });
      if (returnTo) failureParams.set("returnTo", returnTo);
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: destination,
        errorCallbackURL: `${registering ? "/register" : "/login"}?${failureParams}`,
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

      <div className="mt-6">
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <button
          type="button"
          disabled={!googleEnabled || pending}
          onClick={signInWithGoogle}
          aria-describedby={googleHelp ? "google-sign-in-help" : undefined}
          className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-forest outline-offset-4 enabled:cursor-pointer enabled:hover:border-forest/50 focus-visible:outline-2 disabled:bg-cream-shade disabled:text-moss"
        >
          Sign in with Google
        </button>
        {googleHelp && <p id="google-sign-in-help" className="mt-2 text-sm text-moss">{googleHelp}</p>}
      </div>

      <div className="my-5 flex items-center gap-3 text-sm text-moss">
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        <span>or use email</span>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>

      <form method="post" onSubmit={submit} className="space-y-4">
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
        <button
          type="submit"
          disabled={pending}
          className="w-full cursor-pointer rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-cream outline-offset-4 hover:bg-deep-forest focus-visible:outline-2 focus-visible:outline-forest disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? "Please wait…" : registering ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 border-t border-line pt-5 text-sm text-moss">
        {registering ? "Already have an account? " : "New to EventSphere? "}
        <Link href={`${registering ? "/login" : "/register"}${returnQuery}`} className="font-semibold text-forest underline underline-offset-4">
          {registering ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
