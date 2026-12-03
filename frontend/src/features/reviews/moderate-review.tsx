"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

export function ModerateReview({ apiBase, id, revision, hidden }: { apiBase: string; id: string; revision: number; hidden: boolean }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");

  function moderate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason");
    setError("");
    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, `admin/reviews/${id}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: hidden ? "published" : "hidden", revision, reason }),
        });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "We couldn’t update this review. Try again.");
      }
    });
  }

  return (
    <form method="post" onSubmit={moderate} className="mt-4 border-t border-line pt-4">
      <fieldset disabled={busy} className="space-y-3">
        {!hidden && (
          <label className="grid max-w-xl gap-1.5 text-sm font-semibold">
            Reason for hiding
            <textarea name="reason" required rows={2} maxLength={500} className={organizerFieldClass} />
          </label>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button className={organizerSaveClass}>{busy ? "Saving…" : hidden ? "Restore review" : "Hide review"}</button>
      </fieldset>
    </form>
  );
}
