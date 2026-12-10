"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function signOut() {
    setError(false);
    setPending(true);

    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error(result.error.message);
      router.replace("/");
      router.refresh();
    } catch {
      setError(true);
      setPending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={signOut}
        disabled={pending}
        className="cursor-pointer rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold outline-offset-4 hover:border-forest/50 focus-visible:outline-2 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">Sign-out failed. Please try again.</p>}
    </div>
  );
}
