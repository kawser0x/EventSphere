"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";

export function BookingAction({ apiBase, id, action }: { apiBase: string; id: string; action: "cancel" | "complete" | "admin-cancel" }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const cancelling = action !== "complete";
  const adminCancellation = action === "admin-cancel";
  const label = cancelling ? "Cancel booking" : "Mark completed";

  function apply(reason: string) {
    setError("");
    startTransition(async () => {
      try {
        const paths = { cancel: `bookings/${id}/cancel`, complete: `organizer/bookings/${id}/complete`, "admin-cancel": `admin/bookings/${id}/cancel` };
        await requestAccountApi(apiBase, paths[action], {
          method: "PATCH",
          ...(adminCancellation && { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) }),
        });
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
      <form onSubmit={(event) => {
        event.preventDefault();
        apply(String(new FormData(event.currentTarget).get("reason") ?? "").trim());
      }} className="mt-3">
        {adminCancellation && (
          <label className="block max-w-xl text-sm font-medium">
            Cancellation reason visible to the customer and organizer
            <textarea name="reason" className={`${organizerFieldClass} mt-1`} rows={2} maxLength={500} required disabled={busy} />
          </label>
        )}
        <button type="submit" disabled={busy} className={`${organizerSaveClass} ${adminCancellation ? "mt-3 bg-red-800 enabled:hover:bg-red-900" : ""}`}>
          {busy ? "Saving…" : cancelling ? "Confirm cancellation" : "Confirm completion"}
        </button>
      </form>
    </details>
  );
}
