"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";

type ManagedRole = "user" | "organizer";
type Update = { action: "setRole"; role: ManagedRole } | { action: "ban"; reason: string } | { action: "unban" };

export function AccountActions({ id, role, suspended }: { id: string; role: ManagedRole; suspended: boolean }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const nextRole = role === "user" ? "organizer" : "user";

  function apply(update: Update) {
    setMessage("");
    startTransition(async () => {
      try {
        const response = await fetch(`/api/admin/accounts/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(update),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => null);
          setMessage(result?.error?.message ?? "We couldn’t update this account. Try again.");
          return;
        }
        router.refresh();
      } catch {
        setMessage("We couldn’t update this account. Try again.");
      }
    });
  }

  return (
    <details className="mt-4 border-t border-line pt-3">
      <summary className="w-fit cursor-pointer text-sm font-semibold underline-offset-4 hover:underline">Manage account</summary>
      <fieldset disabled={busy} className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-[#f2f5ee] p-4">
          <p className="text-sm text-moss">Change this account’s dashboard access.</p>
          <button type="button" onClick={() => apply({ action: "setRole", role: nextRole })} className={`${organizerSaveClass} mt-3`}>
            Change to {nextRole === "user" ? "customer" : "organizer"}
          </button>
        </div>
        <div className="rounded-xl bg-[#f2f5ee] p-4">
          {suspended ? (
            <button type="button" onClick={() => apply({ action: "unban" })} className={organizerSaveClass}>Restore account access</button>
          ) : (
            <form onSubmit={(event) => {
              event.preventDefault();
              const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
              apply({ action: "ban", reason });
            }}>
              <label htmlFor={`ban-reason-${id}`} className="text-sm font-medium">Suspension reason</label>
              <textarea id={`ban-reason-${id}`} name="reason" className={`${organizerFieldClass} mt-1`} rows={2} maxLength={500} required />
              <button type="submit" className={`${organizerSaveClass} mt-2 bg-red-800 enabled:hover:bg-red-900`}>Suspend account</button>
            </form>
          )}
        </div>
      </fieldset>
      {busy && <p role="status" className="mt-2 text-sm text-moss">Saving…</p>}
      {message && <p role="alert" className="mt-2 text-sm text-red-700">{message}</p>}
    </details>
  );
}
