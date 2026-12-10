"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

export function BlogCommentForm({ apiBase, postId, page }: { apiBase: string; postId: string; page: number }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const requestId = useRef<{ text: string; id: string }>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body") ?? "").trim();
    setSaved(false);
    setError("");
    if (!body) {
      setError("Write a comment before posting.");
      return;
    }
    if (requestId.current?.text !== body && typeof crypto.randomUUID === "function") {
      requestId.current = { text: body, id: crypto.randomUUID() };
    }

    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, `blogs/${postId}/comments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body, request_id: requestId.current?.id }),
          signal: AbortSignal.timeout(15000),
        });
        requestId.current = null;
        form.reset();
        setSaved(true);
        if (page > 1) router.replace(`/blogs/${postId}#comments`);
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "The comment couldn’t be posted. Try again.");
      }
    });
  }

  return (
    <form method="post" onSubmit={submit}>
      <fieldset disabled={busy} className="grid min-w-0 gap-3">
        <label className="grid gap-1.5 text-sm font-semibold">
          Write a comment
          <textarea name="body" required maxLength={2000} rows={3} className={`${organizerFieldClass} resize-y font-normal`} />
        </label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {saved && <p role="status" className="text-sm text-forest">Comment posted.</p>}
        <button type="submit" className={`${organizerSaveClass} justify-self-start`}>{busy ? "Posting…" : "Post comment"}</button>
      </fieldset>
    </form>
  );
}
