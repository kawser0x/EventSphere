"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

export function SaveEventButton({ apiBase, eventId, initiallySaved, inSavedList = false }: {
  apiBase: string; eventId: string; initiallySaved: boolean; inSavedList?: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initiallySaved);
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggleSave() {
    setError("");
    startTransition(async () => {
      try {
        const response = await requestAccountApi(apiBase, `saved-events/${eventId}`, { method: saved ? "DELETE" : "POST" });
        const { data }: { data: { saved: boolean } } = await response.json();
        setSaved(data.saved);
        if (inSavedList) router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "We couldn’t update your saved events. Try again.");
      }
    });
  }

  return (
    <div>
      <button type="button" onClick={toggleSave} disabled={busy || (inSavedList && !saved)}
        className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold outline-offset-2 transition-colors hover:border-forest/50 focus-visible:outline-2 focus-visible:outline-forest disabled:opacity-60">
        {busy ? "Saving…" : inSavedList ? "Remove from saved" : saved ? "Unsave event" : "Save event"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
