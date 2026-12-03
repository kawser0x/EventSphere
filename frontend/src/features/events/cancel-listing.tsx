"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { OrganizerApiError, requestOrganizerApi } from "@/features/organizers/organizer-api";

export function CancelListing({ apiBase, id, revision }: { apiBase: string; id: string; revision: number }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");

  function cancel() {
    setError("");
    startTransition(async () => {
      try {
        await requestOrganizerApi(apiBase, `organizer/events/${id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision }),
        });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof OrganizerApiError ? failure.message : "Couldn’t cancel the listing. Try again.");
      }
    });
  }

  return (
    <details className="rounded-2xl border border-red-200 bg-white p-5">
      <summary className="cursor-pointer font-semibold text-red-800">Cancel listing</summary>
      <p className="mt-3 text-sm text-moss">Cancelling removes this listing from Explore and ends its review.</p>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <button type="button" disabled={busy} onClick={cancel}
        className="mt-3 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-60">
        {busy ? "Cancelling…" : "Confirm cancellation"}
      </button>
    </details>
  );
}
