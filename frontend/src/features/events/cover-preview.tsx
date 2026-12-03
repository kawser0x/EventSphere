"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { OrganizerApiError, requestOrganizerApi } from "@/features/organizers/organizer-api";

export function CoverPreview({ apiBase, path, title }: { apiBase: string; path: string; title: string }) {
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => { if (source) URL.revokeObjectURL(source); }, [source]);

  async function preview() {
    setLoading(true);
    setError("");
    try {
      const response = await requestOrganizerApi(apiBase, path);
      const blob = await response.blob();
      if (!["image/jpeg", "image/png", "image/webp"].includes(blob.type)) throw new Error("Unexpected cover image");
      setSource(URL.createObjectURL(blob));
    } catch (failure) {
      setError(failure instanceof OrganizerApiError ? failure.message : "Couldn’t load the cover. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return source ? (
    <div className="relative aspect-[16/9] max-w-lg overflow-hidden rounded-xl bg-cream-shade">
      <Image src={source} alt={`Cover image for ${title}`} fill unoptimized className="object-contain" />
    </div>
  ) : (
    <div>
      <button type="button" disabled={loading} onClick={preview}
        className="rounded-lg border border-line px-3 py-2 text-sm font-medium hover:border-forest/50 disabled:opacity-60">
        {loading ? "Loading cover…" : "Preview cover"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
