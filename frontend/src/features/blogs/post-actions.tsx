"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import { BlogPostForm } from "./post-form";

export function BlogPostActions({ apiBase, post, canEdit }: {
  apiBase: string;
  post: { id: string; title: string; body: string; revision: number };
  canEdit: boolean;
}) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");

  function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, `blogs/${post.id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: post.revision }),
          signal: AbortSignal.timeout(15000),
        });
        router.replace("/blogs");
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "The post couldn’t be deleted. Try again.");
      }
    });
  }

  const summary = "w-fit cursor-pointer rounded-sm font-semibold outline-offset-4 hover:underline focus-visible:outline-2";

  return (
    <div className="space-y-3 border-t border-line pt-5 text-sm">
      {canEdit && (
        <details name="blog-post-action" className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <summary className={summary}>Edit post</summary>
          <div className="mt-4"><BlogPostForm apiBase={apiBase} post={post} /></div>
        </details>
      )}
      <details name="blog-post-action" className="rounded-xl border border-danger-border bg-surface p-4 sm:p-5">
        <summary className={`${summary} text-danger`}>Delete post</summary>
        <p className="mt-3 text-moss">Deleting this post also removes its comments.</p>
        <form method="post" onSubmit={remove} className="mt-3 space-y-2">
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy}
            className="rounded-lg bg-red-800 px-4 py-2.5 text-sm font-semibold text-white outline-offset-4 enabled:hover:bg-red-900 focus-visible:outline-2 focus-visible:outline-danger disabled:opacity-60">
            {busy ? "Deleting…" : "Confirm deletion"}
          </button>
        </form>
      </details>
    </div>
  );
}
