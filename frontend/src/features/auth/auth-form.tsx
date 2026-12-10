"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { isValidNewPassword, minimumPasswordLength, passwordRequirements } from "./password-policy";
import { isBlogReturnPath } from "./event-return";

const fieldStyles = "w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-base text-forest outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest";
const accountTypes = [
  { value: "user", label: "Customer", description: "Find events and book tickets or services." },
  { value: "organizer", label: "Organizer", description: "Publish events and manage reservations." },
] as const;
type AccountType = (typeof accountTypes)[number]["value"];

export function AuthForm({
  mode,
  googleEnabled,
  googleFailed = false,
  googleAccountUnlinked = false,
  initialAccountType = "user",
  returnTo,
}: {
  mode: "login" | "register";
  googleEnabled: boolean;
  googleFailed?: boolean;
  googleAccountUnlinked?: boolean;
  initialAccountType?: AccountType;
  returnTo?: string;
}) {
  const registering = mode === "register";
  const blogReturn = isBlogReturnPath(returnTo);
  const destination = blogReturn ? returnTo : returnTo ? `/dashboard?${new URLSearchParams({ returnTo })}` : "/dashboard";
  const router = useRouter();
  const [accountType, setAccountType] = useState<AccountType>(initialAccountType);
  const [error, setError] = useState(googleAccountUnlinked
    ? "Sign in with your existing email and password, then connect Google from your Organizer account profile."
    : googleFailed ? "Google sign-in couldn’t be completed. Please try again." : "");
  const [pending, setPending] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const nextParams = new URLSearchParams();
  if (returnTo) nextParams.set("returnTo", returnTo);
  if (accountType === "organizer") nextParams.set("role", accountType);
  const nextQuery = nextParams.toString();
  const returnQuery = nextQuery ? `?${nextQuery}` : "";
  const googleHelp = googleEnabled ? undefined : "Google sign-in is unavailable right now.";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if (registering && !isValidNewPassword(password)) {
      setError(passwordRequirements);
      return;
    }
    setError("");
    setPending(true);

    try {
      const registration = { name: String(fields.get("name") ?? "").trim(), email, password, signupRole: accountType };
      const result = registering
        ? await authClient.signUp.email(registration)
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(result.error.message || "We couldn’t complete your request. Please try again.");
        setPending(false);
        return;
      }

      if (blogReturn) {
        window.location.replace(destination);
      } else {
        router.replace(destination);
        router.refresh();
      }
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
      const failureParams = new URLSearchParams(nextParams);
      failureParams.set("google", "failed");
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: destination,
        errorCallbackURL: `${registering ? "/register" : "/login"}?${failureParams}`,
        additionalData: { signupRole: accountType },
      });

      if (result.error) throw new Error(result.error.message);
    } catch {
      setError("Google sign-in couldn’t be started. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto my-10 w-[calc(100%-2.5rem)] max-w-lg rounded-[1.65rem] border border-line bg-surface p-6 sm:my-16 sm:p-8">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {registering ? "Create an account" : "Sign in"}
      </h1>

      <fieldset disabled={pending} className="mt-6 grid grid-cols-2 gap-2 sm:gap-3">
        <legend className="mb-2 text-sm font-semibold">{registering ? "Create an account as" : "Sign in as"}</legend>
        {accountTypes.map(({ value, label, description }) => (
          <label key={value} className="cursor-pointer">
            <input type="radio" name="accountType" value={value} checked={accountType === value}
              onChange={() => { setAccountType(value); setError(""); }} className="peer sr-only" />
            <span className="block h-full rounded-xl border border-line bg-cream px-3 py-3 peer-checked:border-forest peer-checked:bg-cream-shade peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest sm:px-4">
              <span className="block text-sm font-semibold">{label}</span>
              <span className="mt-1 block text-xs leading-relaxed text-moss">{description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="mt-4 rounded-lg bg-danger-surface px-3 py-2 text-sm text-danger">{error}</p>}

      <div className="mt-5">
        <button
          type="button"
          disabled={!googleEnabled || pending}
          onClick={signInWithGoogle}
          aria-describedby={googleHelp ? "google-sign-in-help" : undefined}
          className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-forest outline-offset-4 enabled:cursor-pointer enabled:hover:border-forest/50 focus-visible:outline-2 disabled:bg-cream-shade disabled:text-moss"
        >
          {registering ? "Sign up with Google" : "Sign in with Google"}
        </button>
        {googleHelp && <p id="google-sign-in-help" className="mt-2 text-sm text-moss">{googleHelp}</p>}
      </div>

      <div className="mt-5 flex items-center gap-3 text-sm text-moss">
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        <span>or use email</span>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>

      <form method="post" onSubmit={submit} className="mt-5 space-y-4">
        {registering && (
          <label className="block text-sm font-semibold">
            Full name
            <input name="name" autoComplete="name" required maxLength={100} className={`${fieldStyles} mt-1.5`} />
          </label>
        )}
        <label className="block text-sm font-semibold">
          Email address
          <input name="email" type="email" autoComplete="email" required maxLength={254} className={`${fieldStyles} mt-1.5`} />
        </label>
        <div>
          <label htmlFor="auth-password" className="block text-sm font-semibold">Password</label>
          <div className="relative mt-1.5">
            <input
              id="auth-password"
              name="password"
              type={passwordVisible ? "text" : "password"}
              autoComplete={registering ? "new-password" : "current-password"}
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={registering ? minimumPasswordLength : undefined}
              maxLength={128}
              aria-describedby={registering ? "password-hint" : undefined}
              className={`${fieldStyles} pr-20`}
            />
            <button
              type="button"
              aria-controls="auth-password"
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              onClick={() => setPasswordVisible((visible) => !visible)}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-cream-shade focus-visible:outline-2 focus-visible:outline-forest"
            >
              {passwordVisible ? "Hide" : "Show"}
            </button>
          </div>
        </div>
        {registering && <p id="password-hint" className="text-sm text-moss">{passwordRequirements}</p>}
        <button
          type="submit"
          disabled={pending}
          className="w-full cursor-pointer rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-on-brand outline-offset-4 hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-forest disabled:cursor-wait disabled:opacity-70"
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
