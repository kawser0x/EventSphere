"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import { organizerSaveClass } from "@/features/organizers/form-styles";

export function BookingAction({ apiBase, id, action }: { apiBase: string; id: string; action: "cancel" | "complete" }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const cancelling = action === "cancel";
  const label = cancelling ? "Cancel booking" : "Mark completed";

  function apply() {
    setError("");
    startTransition(async () => {
      try {
        const path = cancelling ? `bookings/${id}/cancel` : `organizer/bookings/${id}/complete`;
        await requestAccountApi(apiBase, path, { method: "PATCH" });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "We couldn’t update this booking. Try again.");
      }
    });
  }

  return (
    <details className="mt-4 border-t border-line pt-3">
      <summary className="w-fit cursor-pointer text-sm font-semibold underline-offset-4 hover:underline">{label}</summary>
      <p className="mt-2 text-sm text-moss">
        {cancelling ? "Cancelling releases the reserved seats or service date." : "Mark this booking completed once you have provided the event or service."}
      </p>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <button type="button" onClick={apply} disabled={busy} className={`${organizerSaveClass} mt-3`}>
        {busy ? "Saving…" : cancelling ? "Confirm cancellation" : "Confirm completion"}
      </button>
    </details>
  );
}
