"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";

type BookingMutation = "cancel" | "complete" | "admin-cancel" | "confirm" | "reject";

export function BookingAction({ apiBase, id, action, canConfirm = false }: {
  apiBase: string; id: string; action: "cancel" | "complete" | "admin-cancel" | "decision"; canConfirm?: boolean;
}) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const cancelling = action !== "complete";
  const adminCancellation = action === "admin-cancel";
  const label = cancelling ? "Cancel booking" : "Mark completed";

  function apply(mutation: BookingMutation, reason = "") {
    setError("");
    startTransition(async () => {
      try {
        const paths = {
          cancel: `bookings/${id}/cancel`,
          "admin-cancel": `admin/bookings/${id}/cancel`,
          confirm: `organizer/bookings/${id}/confirm`,
          reject: `organizer/bookings/${id}/reject`,
          complete: `organizer/bookings/${id}/complete`,
        };
        await requestAccountApi(apiBase, paths[mutation], {
          method: "PATCH",
          ...(mutation === "admin-cancel" && { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) }),
        });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "We couldn’t update this booking. Try again.");
      }
    });
  }

  if (action === "decision") {
    return (
      <div className="mt-4 space-y-2 border-t border-line pt-3">
        <fieldset disabled={busy} className="flex flex-wrap gap-2">
          <legend className="sr-only">Respond to booking request</legend>
          {canConfirm && <button type="button" onClick={() => apply("confirm")} className={organizerSaveClass}>Confirm booking</button>}
          <button type="button" onClick={() => apply("reject")}
            className="rounded-lg border border-danger-border px-4 py-2.5 text-sm font-semibold text-danger outline-offset-2 enabled:hover:bg-danger-surface focus-visible:outline-2 disabled:opacity-60">
            Reject booking
          </button>
        </fieldset>
        {busy && <p role="status" className="text-sm text-moss">Saving decision…</p>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <details className="mt-4 border-t border-line pt-3">
      <summary className="w-fit cursor-pointer text-sm font-semibold underline-offset-4 hover:underline">{label}</summary>
      <p className="mt-2 text-sm text-moss">
        {cancelling ? "Cancelling releases the reserved seats or service date." : "Mark this booking completed once you have provided the event or service."}
      </p>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      <form onSubmit={(event) => {
        event.preventDefault();
        apply(action, String(new FormData(event.currentTarget).get("reason") ?? "").trim());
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
