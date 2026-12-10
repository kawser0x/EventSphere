"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { documentTypes, organizerCategories, type OrganizerApplication } from "./application";
import { OrganizerCategoryFields } from "./category-fields";
import { organizerFieldClass, organizerSaveClass } from "./form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

export function ApplicationForm({
  apiBase,
  application,
  districts,
}: {
  apiBase: string;
  application: OrganizerApplication | null;
  districts: string[];
}) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<AccountRequestError | null>(null);
  const [categories, setCategories] = useState(() => organizerCategories(application));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      try {
        await requestAccountApi(apiBase, "organizer/application", { method: "POST", body });
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure : new AccountRequestError("Could not send the application. Try again."));
      }
    });
  }

  function fieldError(name: string) {
    return error?.fields[name] ? <span id={`application-error-${name}`} className="block text-sm text-danger">{error.fields[name]}</span> : null;
  }

  function fieldAccessibility(name: string) {
    return error?.fields[name] ? { "aria-invalid": true, "aria-describedby": `application-error-${name}` } : {};
  }

  return (
    <form onSubmit={submit} className="mt-5">
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">
          Business name
          <input name="business_name" defaultValue={application?.business_name} required maxLength={140} autoComplete="organization" className={organizerFieldClass} {...fieldAccessibility("business_name")} />
          {fieldError("business_name")}
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Phone number
          <input name="phone" type="tel" defaultValue={application?.phone ?? ""} required maxLength={24} autoComplete="tel" className={organizerFieldClass} {...fieldAccessibility("phone")} />
          {fieldError("phone")}
        </label>
        <div className="grid gap-1.5 text-sm font-medium">
          <label htmlFor="application-district">District</label>
          <select id="application-district" name="district" defaultValue={application?.district ?? ""} required className={organizerFieldClass} {...fieldAccessibility("district")}>
            <option value="">Select a district</option>
            {districts.map((district) => <option key={district}>{district}</option>)}
          </select>
          {fieldError("district")}
        </div>
        <label className="grid gap-1.5 text-sm font-medium">
          Business address
          <input name="address" defaultValue={application?.address ?? ""} required maxLength={250} autoComplete="street-address" className={organizerFieldClass} {...fieldAccessibility("address")} />
          {fieldError("address")}
        </label>
        <OrganizerCategoryFields id="application-categories" selected={categories} onChange={setCategories}
          error={error?.fields.category_specializations} />
      </fieldset>

      <fieldset disabled={busy} className="mt-6 min-w-0 rounded-2xl border border-line bg-cream p-4 sm:p-5" aria-describedby="document-guidance">
        <legend className="px-1 text-sm font-semibold">Verification documents</legend>
        <p id="document-guidance" className="text-sm text-moss">
          Add at least one PDF, JPEG, or PNG file, up to 5 MB each.
          {application?.verification_status === "rejected" && " Upload your documents again for the new review."}
        </p>
        <div className="mt-4 grid gap-3">
          {Object.entries(documentTypes).map(([id, name]) => (
            <label key={id} className="grid min-w-0 gap-1.5 text-sm font-medium">
              {name}
              <input name={`documents[${id}]`} type="file" accept=".pdf,.jpg,.jpeg,.png" className={`${organizerFieldClass} truncate bg-surface file:mr-2 file:rounded-md file:bg-cream-shade file:px-2 file:py-1 file:text-forest`}
                {...fieldAccessibility("documents")} />
            </label>
          ))}
          {fieldError("documents")}
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error.message}</p>}
      <button disabled={busy} className={`${organizerSaveClass} mt-4`}>
        {busy ? "Submitting…" : application ? "Resubmit application" : "Submit application"}
      </button>
    </form>
  );
}
