"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { OrganizerApiError, requestOrganizerApi } from "./organizer-api";

export function ReviewForm({
  apiBase, applicationId, documentId,
}: { apiBase: string; applicationId: string; documentId: string }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter;
    if (!(button instanceof HTMLButtonElement)) return;
    const status = button.value;
    const reason = new FormData(event.currentTarget).get("reason");
    setError("");
    startTransition(async () => {
      try {
        await requestOrganizerApi(apiBase, `admin/organizers/${applicationId}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, document_id: documentId, reason }),
        });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof OrganizerApiError ? failure.fields.reason ?? failure.message : "Could not save the decision. Try again.");
      }
    });
  }

  return (
    <form onSubmit={review} className="mt-5 border-t border-line pt-4">
      <fieldset disabled={busy} className="space-y-3">
        <label className="grid gap-1.5 text-sm font-medium">
          Rejection reason (required to reject)
          <textarea name="reason" rows={2} required maxLength={500} className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm" />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button value="approved" formNoValidate className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white enabled:hover:bg-deep-forest disabled:opacity-60">Approve</button>
          <button value="rejected" className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-60">Reject</button>
          {busy && <p role="status" className="self-center text-sm text-moss">Saving decision…</p>}
        </div>
      </fieldset>
    </form>
  );
}
