"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";

export function AccountProfileForm({ account, compact = false }: { account: { name: string; email: string }; compact?: boolean }) {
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
    <form onSubmit={save} className={compact ? undefined : "mt-4"}>
      <fieldset disabled={busy} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Display name
          <input
            name="name"
            autoComplete="name"
            required
            maxLength={120}
            value={name}
            onChange={(event) => { setName(event.target.value); setSaved(false); setError(""); }}
            className={organizerFieldClass}
          />
        </label>
        <dl className="text-sm">
          <dt className="text-moss">Sign-in email</dt>
          <dd className="mt-1 wrap-anywhere font-medium">{account.email}</dd>
        </dl>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {saved && <p role="status" className="text-sm font-medium text-forest">Account profile saved.</p>}
        <div className={compact ? "flex justify-end" : undefined}>
          <button disabled={compact && name.trim() === account.name.trim()} className={organizerSaveClass}>
            {busy ? "Saving…" : compact ? "Save changes" : "Save account profile"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
