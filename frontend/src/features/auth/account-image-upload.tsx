"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { organizerFieldClass, organizerSaveClass, organizerSecondaryClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import { profilePhoto } from "./profile-photo";

export function AccountImageUpload({ apiBase, path, kind, image, initials, compact = false }: {
  apiBase: string; path: string; kind: "logo" | "profile"; image?: string | null; initials?: string; compact?: boolean;
}) {
  const router = useRouter();
  const guidance = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [fileName, setFileName] = useState("");
  const label = kind === "logo" ? "Business logo" : "Profile image";
  const source = profilePhoto(image);
  const size = compact ? 56 : 72;
  const photoClass = compact ? "size-14" : "size-[4.5rem]";

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    setSaved(false);
    setError("");

    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, path, { method: "POST", body });
        form.reset();
        setFileName("");
        setSaved(true);
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "Couldn’t upload the image. Try again.");
      }
    });
  }

  function cancelSelection() {
    if (fileInput.current) fileInput.current.value = "";
    setFileName("");
    setError("");
    changeButton.current?.focus();
  }

  const preview = source ? (
    <Image src={source} alt={`Current ${label.toLowerCase()}`} width={size} height={size} unoptimized referrerPolicy="no-referrer"
      className={`${photoClass} shrink-0 border border-line bg-cream-shade ${kind === "logo" ? "rounded-xl object-contain" : "rounded-full object-cover"}`} />
  ) : initials && (
    <span aria-hidden="true" className={`${photoClass} grid shrink-0 place-items-center rounded-full bg-cream-shade text-lg font-semibold text-forest`}>{initials}</span>
  );
  const fileField = (
    <input ref={fileInput} name="image" type="file" required accept="image/jpeg,image/png,image/webp"
      hidden={compact} aria-describedby={guidance}
      onChange={(event) => {
        if (compact) setFileName(event.currentTarget.files?.[0]?.name ?? "");
        setSaved(false);
        setError("");
      }}
      className={compact ? "hidden" : `${organizerFieldClass} truncate file:mr-2 file:rounded-md file:bg-cream-shade file:px-2 file:py-1 file:text-forest`} />
  );
  const guidanceText = "JPEG, PNG, or WebP, up to 3 MB.";

  return (
    <form method="post" onSubmit={upload} className={compact ? undefined : "mt-3"}>
      <fieldset disabled={busy} className="grid min-w-0 gap-3">
        {compact ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <div className="flex min-w-0 items-center gap-3">
                {preview}
                <div className="min-w-0">
                  <h2 id="profile-photo-heading" className="text-sm font-semibold">Profile photo</h2>
                  <p id={guidance} className="mt-0.5 text-xs text-moss">{guidanceText}</p>
                </div>
              </div>
              <button ref={changeButton} type="button" onClick={() => fileInput.current?.click()}
                aria-describedby={guidance} className={organizerSecondaryClass}>Change photo</button>
            </div>
            {fileField}
            {fileName && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg bg-cream px-3 py-2.5">
                <p role="status" className="min-w-0 wrap-anywhere text-sm text-moss">{fileName}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={cancelSelection} className="min-h-10 rounded-md px-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2">Cancel</button>
                  <button type="submit" className={organizerSecondaryClass}>{busy ? "Uploading…" : "Save photo"}</button>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {preview}
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
              {label} file
              {fileField}
            </label>
            <p id={guidance} className="text-xs text-moss">{guidanceText}</p>
            <button type="submit" className={`${organizerSaveClass} justify-self-start`}>
              {busy ? "Uploading…" : kind === "logo" ? "Upload logo" : "Upload profile image"}
            </button>
          </>
        )}
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {saved && <p role="status" className="mt-3 text-sm text-forest">{label} saved.</p>}
    </form>
  );
}
