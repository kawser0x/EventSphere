"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { eventCategories } from "@/features/events/catalog";
import { documentTypes, type OrganizerApplication } from "./application";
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
    return error?.fields[name] ? <span id={`application-error-${name}`} className="block text-sm text-red-700">{error.fields[name]}</span> : null;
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
        <div className="grid gap-1.5 text-sm font-medium">
          <label htmlFor="application-category">Event category</label>
          <select id="application-category" name="category_specialization" defaultValue={application?.category_specialization ?? ""} required className={organizerFieldClass} {...fieldAccessibility("category_specialization")}>
            <option value="">Select a category</option>
            {eventCategories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          {fieldError("category_specialization")}
        </div>
        <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
          Business address
          <input name="address" defaultValue={application?.address ?? ""} required maxLength={250} autoComplete="street-address" className={organizerFieldClass} {...fieldAccessibility("address")} />
          {fieldError("address")}
        </label>
        <fieldset className="grid gap-3 rounded-xl border border-line px-4 pb-4 sm:col-span-2" aria-describedby="document-guidance">
          <legend className="px-1 text-sm font-medium">Verification documents</legend>
          <p id="document-guidance" className="text-sm text-moss">
            Upload at least one PDF, JPEG, or PNG. Each file can be up to 5 MB.
            {application?.verification_status === "rejected" && " Upload the documents again when resubmitting."}
          </p>
          {Object.entries(documentTypes).map(([id, name]) => (
            <label key={id} className="grid gap-1.5 text-sm font-medium">
              {name}
              <input name={`documents[${id}]`} type="file" accept=".pdf,.jpg,.jpeg,.png"
                className={`${organizerFieldClass} file:mr-2 file:rounded file:bg-cream-shade file:px-2 file:py-0.5 file:text-forest`}
                {...fieldAccessibility("documents")} />
            </label>
          ))}
          {fieldError("documents")}
        </fieldset>
        {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error.message}</p>}
        <div className="sm:col-span-2">
          <button className={organizerSaveClass}>
            {busy ? "Submitting…" : application ? "Resubmit application" : "Submit application"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
