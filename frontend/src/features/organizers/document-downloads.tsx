"use client";

import { useState } from "react";
import { documentTypes, type OrganizerDocument } from "./application";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

function DownloadDocument({ document: proof, apiBase }: { document: OrganizerDocument; apiBase: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setBusy(true);
    setError("");
    try {
      const signed = await requestAccountApi(apiBase, `organizer/documents/${proof.id}/url`);
      const { data }: { data: { path: string } } = await signed.json();
      if (!/^files\/[1-9][0-9]{0,19}\.[0-9]{10,11}\.[a-f0-9]{64}$/.test(data.path)) {
        throw new Error("Invalid download path");
      }
      const response = await requestAccountApi(apiBase, data.path);
      const blobUrl = URL.createObjectURL(await response.blob());
      const link = window.document.createElement("a");
      link.href = blobUrl;
      link.download = proof.original_name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (failure) {
      setError(failure instanceof AccountRequestError ? failure.message : "Could not download the document. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <button type="button" disabled={busy} onClick={download} className="break-all text-left text-sm font-medium underline decoration-moss/45 underline-offset-4 disabled:opacity-60">
        {busy ? "Downloading…" : `Download ${documentTypes[proof.document_type].toLowerCase()}`}
      </button>
      <span className="block break-all text-xs text-moss">{proof.original_name}</span>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </li>
  );
}

export function DocumentDownloads({ documents, apiBase }: { documents: OrganizerDocument[]; apiBase: string }) {
  if (documents.length === 0) return null;

  return (
    <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
      {documents.map((document) => <DownloadDocument key={document.id} document={document} apiBase={apiBase} />)}
    </ul>
  );
}
