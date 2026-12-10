"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

export function CancelListing({ apiBase, id, revision, scope = "organizer" }: {
  apiBase: string; id: string; revision: number; scope?: "organizer" | "admin";
}) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");

  function cancel() {
    setError("");
    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, `${scope}/events/${id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision }),
        });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "Couldn’t cancel the listing. Try again.");
      }
    });
  }

  return (
    <details className="rounded-2xl border border-danger-border bg-surface p-5">
      <summary className="cursor-pointer font-semibold text-danger">Cancel listing</summary>
      <p className="mt-3 text-sm text-moss">Cancelling removes this listing from Explore and cancels any pending or confirmed bookings.</p>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      <button type="button" disabled={busy} onClick={cancel}
        className="mt-3 rounded-lg border border-danger-border px-3 py-2 text-sm font-semibold text-danger hover:bg-danger-surface disabled:opacity-60">
        {busy ? "Cancelling…" : "Confirm cancellation"}
      </button>
    </details>
  );
}
