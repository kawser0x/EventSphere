"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { organizerCategories, type OrganizerApplication } from "./application";
import { OrganizerCategoryFields } from "./category-fields";
import { organizerFieldClass, organizerSaveClass } from "./form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

export function BusinessProfileForm({ profile, apiBase }: { profile: OrganizerApplication; apiBase: string }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<AccountRequestError | null>(null);
  const [saved, setSaved] = useState(false);
  const [details, setDetails] = useState({
    phone: profile.phone ?? "",
    category_specializations: organizerCategories(profile),
    bio: profile.bio ?? "",
  });

  function edit<Field extends keyof typeof details>(field: Field, value: (typeof details)[Field]) {
    setDetails((current) => ({ ...current, [field]: value }));
    setSaved(false);
    setError(null);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    const changes = {
      ...(details.phone !== (profile.phone ?? "") && { phone: details.phone }),
      ...(details.bio !== (profile.bio ?? "") && { bio: details.bio }),
      ...(details.category_specializations.join(",") !== organizerCategories(profile).join(",")
        && { category_specializations: details.category_specializations }),
    };
    if (Object.keys(changes).length === 0) {
      setSaved(true);
      return;
    }

    startTransition(async () => {
      try {
        const response = await requestAccountApi(apiBase, "organizer/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(changes),
        });
        const { data }: { data: OrganizerApplication } = await response.json();
        setDetails({ phone: data.phone ?? "", category_specializations: organizerCategories(data), bio: data.bio ?? "" });
        setSaved(true);
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure : new AccountRequestError("Couldn’t save your business profile. Try again."));
      }
    });
  }

  function fieldError(field: keyof typeof details) {
    return error?.fields[field] && (
      <p id={`business-profile-error-${field}`} className="text-sm text-danger">{error.fields[field]}</p>
    );
  }

  function fieldAccessibility(field: keyof typeof details) {
    return error?.fields[field] ? { "aria-invalid": true, "aria-describedby": `business-profile-error-${field}` } : {};
  }

  return (
    <form onSubmit={save} className="mt-5">
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5 text-sm sm:col-span-2">
          <label htmlFor="business-profile-phone" className="font-medium">Business phone</label>
          <input id="business-profile-phone" type="tel" autoComplete="tel" maxLength={24} required className={organizerFieldClass}
            value={details.phone} onChange={(event) => edit("phone", event.target.value)} {...fieldAccessibility("phone")} />
          {fieldError("phone")}
        </div>
        <OrganizerCategoryFields id="business-profile-categories" selected={details.category_specializations}
          onChange={(categories) => edit("category_specializations", categories)} error={error?.fields.category_specializations} />
        <div className="grid gap-1.5 text-sm sm:col-span-2">
          <label htmlFor="business-profile-bio" className="font-medium">About your business</label>
          <textarea id="business-profile-bio" rows={4} maxLength={600} className={organizerFieldClass}
            value={details.bio} onChange={(event) => edit("bio", event.target.value)} {...fieldAccessibility("bio")} />
          {fieldError("bio")}
        </div>
        {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error.message}</p>}
        {saved && <p role="status" className="text-sm font-medium text-forest sm:col-span-2">Business profile saved.</p>}
        <div className="sm:col-span-2">
          <button className={organizerSaveClass}>
            {busy ? "Saving…" : "Save business profile"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
