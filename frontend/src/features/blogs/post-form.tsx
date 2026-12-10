"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

export function BlogPostForm({ apiBase, post }: {
  apiBase: string;
  post?: { id: string; title: string; body: string; revision: number };
}) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const requestId = useRef<{ content: string; id: string }>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const body = String(form.get("body") ?? "").trim();
    setSaved(false);
    setError("");

    if (!title || !body) {
      setError("Enter a title and write your post.");
      return;
    }
    const content = JSON.stringify({ title, body });
    if (!post && requestId.current?.content !== content && typeof crypto.randomUUID === "function") {
      requestId.current = { content, id: crypto.randomUUID() };
    }

    startTransition(async () => {
      try {
        const response = await requestAccountApi(apiBase, post ? `blogs/${post.id}` : "blogs", {
          method: post ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, body, revision: post?.revision, request_id: post ? undefined : requestId.current?.id }),
          signal: AbortSignal.timeout(15000),
        });
        if (post) {
          setSaved(true);
        } else {
          const { data }: { data: { id: string } } = await response.json();
          router.replace(`/blogs/${data.id}`);
        }
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.fields.title ?? failure.fields.body ?? failure.message : "The post couldn’t be saved. Try again.");
      }
    });
  }

  return (
    <form method="post" onSubmit={submit}>
      <fieldset disabled={busy} className="grid min-w-0 gap-5">
        <label className="grid gap-1.5 text-sm font-semibold">
          Title
          <input name="title" required maxLength={160} defaultValue={post?.title} className={organizerFieldClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          Post
          <textarea name="body" required maxLength={12000} rows={10} defaultValue={post?.body}
            className={`${organizerFieldClass} resize-y font-normal leading-relaxed`} />
        </label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {saved && <p role="status" className="text-sm font-medium text-forest">Post updated.</p>}
        <button type="submit" className={`${organizerSaveClass} justify-self-start`}>{busy ? "Saving…" : post ? "Save changes" : "Publish post"}</button>
      </fieldset>
    </form>
  );
}
