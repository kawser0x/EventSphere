"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function CatalogUnavailable({ message }: { message: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div role="status" className="rounded-[1.35rem] border border-line bg-surface px-6 py-9 text-center text-moss">
      <p>{message}</p>
      <button
        type="button"
        onClick={() => startTransition(() => router.refresh())}
        disabled={pending}
        className="mt-4 cursor-pointer rounded-full bg-citrus px-4 py-2 text-sm font-semibold text-on-citrus outline-offset-4 hover:bg-citrus-hover focus-visible:outline-2 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Trying again…" : "Try again"}
      </button>
    </div>
  );
}
