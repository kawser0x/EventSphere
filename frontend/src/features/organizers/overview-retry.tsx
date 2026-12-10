"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function OverviewRetry({ message }: { message: string }) {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <p role="alert" className="text-danger">{message}</p>
      <button
        type="button"
        disabled={retrying}
        onClick={() => startTransition(() => router.refresh())}
        className="min-h-9 cursor-pointer rounded-md font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-wait"
      >
        {retrying ? "Retrying…" : "Retry"}
      </button>
    </div>
  );
}
