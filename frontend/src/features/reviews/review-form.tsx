"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import { ratingDimensions, type Review } from "./review";

const ratingFields = [{ key: "rating", label: "Overall rating" }, ...ratingDimensions] as const;

export function ReviewForm({ apiBase, bookingId, review }: { apiBase: string; bookingId: string; review: Review | null }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<AccountRequestError | null>(null);
  const [confirmation, setConfirmation] = useState("");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const ratings = Object.fromEntries(ratingFields.map(({ key }) => [key, Number(fields.get(key))]));
    const endpoint = review ? `reviews/${review.id}` : "reviews";
    setError(null);
    setConfirmation("");

    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, endpoint, {
          method: review ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ booking_id: bookingId, ...ratings, comment: fields.get("comment"), revision: review?.revision }),
        });
        setConfirmation(review ? "Review updated." : "Review published.");
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure : new AccountRequestError("We couldn’t save your review. Try again."));
      }
    });
  }

  function remove() {
    if (!review) return;
    setError(null);
    setConfirmation("");
    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, `reviews/${review.id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: review.revision }),
        });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure : new AccountRequestError("We couldn’t remove your review. Try again."));
      }
    });
  }

  return (
    <>
      <form method="post" onSubmit={save} onChange={() => setConfirmation("")}>
        <fieldset disabled={busy} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {ratingFields.map(({ key, label }) => (
              <fieldset key={key} className="min-w-0" aria-describedby={error?.fields[key] ? `review-${key}-error` : undefined}>
                <legend className="text-sm font-semibold">{label}</legend>
                <div className="mt-2 grid max-w-80 grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <label key={rating} className="relative cursor-pointer">
                      <input type="radio" name={key} value={rating} required aria-label={`${rating} of 5`}
                        defaultChecked={rating === review?.[key]} className="peer sr-only" />
                      <span aria-hidden="true"
                        className="grid min-h-10 place-items-center rounded-lg border border-line bg-surface text-sm font-semibold transition-colors hover:border-forest/50 peer-checked:border-forest peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">
                        {rating}
                      </span>
                    </label>
                  ))}
                </div>
                {error?.fields[key] && <p id={`review-${key}-error`} className="mt-1 text-sm text-danger">{error.fields[key]}</p>}
              </fieldset>
            ))}
          </div>
          <div className="grid gap-1.5 text-sm">
            <label htmlFor="review-comment" className="font-semibold">Comment (optional)</label>
            <textarea id="review-comment" name="comment" rows={5} maxLength={1000} defaultValue={review?.comment}
              className={organizerFieldClass} aria-invalid={Boolean(error?.fields.comment) || undefined}
              aria-describedby={error?.fields.comment ? "review-comment-error" : undefined} />
          </div>
          {error?.fields.comment && <p id="review-comment-error" className="text-sm text-danger">{error.fields.comment}</p>}
          {error && <p role="alert" className="text-sm text-danger">{error.fields.revision ?? error.message}</p>}
          {confirmation && <p role="status" className="text-sm font-medium text-forest">{confirmation}</p>}
          <button className={organizerSaveClass}>{busy ? "Saving…" : review ? "Save changes" : "Publish review"}</button>
        </fieldset>
      </form>
      {review && (
        <details className="mt-5 border-t border-line pt-4">
          <summary className="w-fit cursor-pointer text-sm font-semibold text-danger">Remove review</summary>
          <p className="mt-2 text-sm text-moss">This permanently removes the ratings and comment. Each booking can be reviewed once.</p>
          <button type="button" disabled={busy} onClick={remove}
            className="mt-3 rounded-lg border border-danger-border px-3 py-2 text-sm font-semibold text-danger hover:bg-danger-surface disabled:opacity-60">
            Confirm removal
          </button>
        </details>
      )}
    </>
  );
}
