"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { eventCategories } from "@/features/events/catalog";
import type { OrganizerApplication } from "./application";
import { OrganizerApiError, requestOrganizerApi } from "./organizer-api";

const inputStyle = "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm";

export function BusinessProfileForm({ profile, apiBase }: { profile: OrganizerApplication; apiBase: string }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<OrganizerApiError | null>(null);
  const [saved, setSaved] = useState(false);
  const [details, setDetails] = useState({
    phone: profile.phone ?? "",
    category_specialization: profile.category_specialization ?? "",
    bio: profile.bio ?? "",
  });

  function edit(field: keyof typeof details, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));
    setSaved(false);
    setError(null);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    const changes = Object.fromEntries(
      Object.entries(details).filter(([field, value]) => value !== (profile[field as keyof typeof details] ?? "")),
    );
    if (Object.keys(changes).length === 0) {
      setSaved(true);
      return;
    }

    startTransition(async () => {
      try {
        const response = await requestOrganizerApi(apiBase, "organizer/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(changes),
        });
        const { data }: { data: OrganizerApplication } = await response.json();
        setDetails({ phone: data.phone ?? "", category_specialization: data.category_specialization ?? "", bio: data.bio ?? "" });
        setSaved(true);
        router.refresh();
      } catch (failure) {
        setError(failure instanceof OrganizerApiError ? failure : new OrganizerApiError("Couldn’t save your business profile. Try again."));
      }
    });
  }

  function fieldError(field: keyof typeof details) {
    return error?.fields[field] && (
      <p id={`business-profile-error-${field}`} className="text-sm text-red-700">{error.fields[field]}</p>
    );
  }

  function fieldAccessibility(field: keyof typeof details) {
    return error?.fields[field] ? { "aria-invalid": true, "aria-describedby": `business-profile-error-${field}` } : {};
  }

  return (
    <form onSubmit={save} className="mt-5">
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5 text-sm">
          <label htmlFor="business-profile-phone" className="font-medium">Business phone</label>
          <input id="business-profile-phone" type="tel" autoComplete="tel" maxLength={24} required className={inputStyle}
            value={details.phone} onChange={(event) => edit("phone", event.target.value)} {...fieldAccessibility("phone")} />
          {fieldError("phone")}
        </div>
        <div className="grid gap-1.5 text-sm">
          <label htmlFor="business-profile-category" className="font-medium">Event specialty</label>
          <select id="business-profile-category" required className={inputStyle} value={details.category_specialization}
            onChange={(event) => edit("category_specialization", event.target.value)} {...fieldAccessibility("category_specialization")}>
            <option value="">Select a category</option>
            {eventCategories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          {fieldError("category_specialization")}
        </div>
        <div className="grid gap-1.5 text-sm sm:col-span-2">
          <label htmlFor="business-profile-bio" className="font-medium">About your business</label>
          <textarea id="business-profile-bio" rows={4} maxLength={600} className={inputStyle}
            value={details.bio} onChange={(event) => edit("bio", event.target.value)} {...fieldAccessibility("bio")} />
          {fieldError("bio")}
        </div>
        {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error.message}</p>}
        {saved && <p role="status" className="text-sm font-medium text-forest sm:col-span-2">Business profile saved.</p>}
        <div className="sm:col-span-2">
          <button className="rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-white enabled:hover:bg-deep-forest disabled:opacity-60">
            {busy ? "Saving…" : "Save business profile"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
