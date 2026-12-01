"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

export function AccountProfileForm({ account }: { account: { name: string; email: string } }) {
  const router = useRouter();
  const [name, setName] = useState(account.name);
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 120) {
      setError("Enter a display name with 1 to 120 characters.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await authClient.updateUser({ name: trimmed });
        if (result.error) throw new Error(result.error.message);
        setName(trimmed);
        setSaved(true);
        router.refresh();
      } catch {
        setError("Couldn’t save your account profile. Try again.");
      }
    });
  }

  return (
    <form onSubmit={save} className="mt-4">
      <fieldset disabled={busy} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Display name
          <input
            name="name"
            autoComplete="name"
            required
            maxLength={120}
            value={name}
            onChange={(event) => { setName(event.target.value); setSaved(false); }}
            className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm"
          />
        </label>
        <dl className="text-sm">
          <dt className="text-moss">Sign-in email</dt>
          <dd className="mt-1 break-all font-medium">{account.email}</dd>
        </dl>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {saved && <p role="status" className="text-sm font-medium text-forest">Account profile saved.</p>}
        <div>
          <button className="rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-white enabled:hover:bg-deep-forest disabled:opacity-60">
            {busy ? "Saving…" : "Save account profile"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
