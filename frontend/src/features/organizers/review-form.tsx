"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

export function ReviewForm({
  apiBase, path, expected,
}: { apiBase: string; path: string; expected: { document_id: string } | { revision: number } }) {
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
        await requestAccountApi(apiBase, path, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, ...expected, reason }),
        });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.fields.reason ?? failure.message : "Could not save the decision. Try again.");
      }
    });
  }

  return (
    <form onSubmit={review} className="mt-5 border-t border-line pt-4">
      <fieldset disabled={busy} className="space-y-3">
        <label className="grid gap-1.5 text-sm font-medium">
          Rejection reason (required to reject)
          <textarea name="reason" rows={2} required maxLength={500} className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm" />
        </label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button value="approved" formNoValidate className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white enabled:hover:bg-brand-hover disabled:opacity-60">Approve</button>
          <button value="rejected" className="rounded-full border border-danger-border px-4 py-2 text-sm font-semibold text-danger disabled:opacity-60">Reject</button>
          {busy && <p role="status" className="self-center text-sm text-moss">Saving decision…</p>}
        </div>
      </fieldset>
    </form>
  );
}
