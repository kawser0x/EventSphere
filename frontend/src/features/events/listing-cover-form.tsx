"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import type { ManagedEvent } from "./management";

export function ListingCoverForm({ apiBase, event, scope = "organizer" }: {
  apiBase: string; event: ManagedEvent; scope?: "organizer" | "admin";
}) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function upload(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const form = formEvent.currentTarget;
    const body = new FormData(form);
    body.set("revision", String(event.revision));
    setError("");
    setSaved(false);
    const file = body.get("cover");
    if (!(file instanceof File) || file.size < 1 || file.size > 3 * 1024 * 1024) {
      setError("Choose an image up to 3 MB.");
      return;
    }

    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, `${scope}/events/${event.id}/cover`, { method: "POST", body });
        form.reset();
        setSaved(true);
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "Couldn’t upload the cover. Try again.");
      }
    });
  }

  return (
    <form onSubmit={upload} className="mt-4">
      <fieldset disabled={busy} className="space-y-3">
        <div className="grid max-w-lg gap-1.5 text-sm">
          <label htmlFor="listing-cover" className="font-medium">{event.cover_revision ? "Replace cover image" : "Cover image"}</label>
          <input id="listing-cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" required
            aria-describedby="listing-cover-guidance" className={`${organizerFieldClass} file:mr-2 file:text-forest`} />
          <p id="listing-cover-guidance" className="text-xs text-moss">
            JPEG, PNG, or WebP up to 3 MB.{scope === "organizer" && " Cover changes go through review."}
          </p>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {saved && <p role="status" className="text-sm text-forest">{scope === "admin" ? "Cover saved." : "Cover submitted for review."}</p>}
        <button className={organizerSaveClass}>{busy ? "Uploading…" : "Upload cover"}</button>
      </fieldset>
    </form>
  );
}
