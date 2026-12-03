"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { OrganizerApiError, requestOrganizerApi } from "@/features/organizers/organizer-api";
import { eventCategories } from "./catalog";
import type { ManagedEvent } from "./management";

export function ListingForm({ apiBase, districts, event }: { apiBase: string; districts: string[]; event?: ManagedEvent }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<OrganizerApiError | null>(null);
  const [saved, setSaved] = useState(false);

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const fields = Object.fromEntries(new FormData(formEvent.currentTarget));
    setError(null);
    setSaved(false);

    startTransition(async () => {
      try {
        const response = await requestOrganizerApi(apiBase, event ? `organizer/events/${event.id}` : "organizer/events", {
          method: event ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...fields, revision: event?.revision }),
        });
        if (event) {
          setSaved(true);
          router.refresh();
        } else {
          const { data }: { data: ManagedEvent } = await response.json();
          router.replace(`/dashboard/organizer/events/${data.id}`);
        }
      } catch (failure) {
        setError(failure instanceof OrganizerApiError ? failure : new OrganizerApiError("Couldn’t save the listing. Try again."));
      }
    });
  }

  function control(name: string) {
    return {
      id: `listing-${name}`, name, required: true, className: organizerFieldClass,
      "aria-invalid": Boolean(error?.fields[name]) || undefined,
      "aria-describedby": error?.fields[name] ? `listing-error-${name}` : undefined,
    };
  }

  function field(name: string, label: string, child: ReactNode, wide = false) {
    return (
      <div className={`grid min-w-0 gap-1.5 text-sm ${wide ? "sm:col-span-2" : ""}`}>
        <label htmlFor={`listing-${name}`} className="font-medium">{label}</label>
        {child}
        {error?.fields[name] && <p id={`listing-error-${name}`} className="text-red-700">{error.fields[name]}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} onChange={() => setSaved(false)}>
      <fieldset disabled={busy} className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        {field("title", "Listing title", <input {...control("title")} defaultValue={event?.title} maxLength={160} />, true)}
        {field("category", "Category", (
          <select {...control("category")} defaultValue={event?.category ?? ""}>
            <option value="">Choose a category</option>
            {eventCategories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        ))}
        {field("type", "Listing type", (
          <select {...control("type")} defaultValue={event?.type ?? "ticketed"}>
            <option value="ticketed">Ticketed event</option>
            <option value="service">Service package</option>
          </select>
        ))}
        {field("event_date", "Date and time (Dhaka)", <input {...control("event_date")} type="datetime-local" defaultValue={event?.event_date.slice(0, 16)} />)}
        {field("district", "District", (
          <select {...control("district")} defaultValue={event?.district ?? ""}>
            <option value="">Choose a Bangladesh district</option>
            {districts.map((district) => <option key={district}>{district}</option>)}
          </select>
        ))}
        {field("venue", "Venue", <input {...control("venue")} defaultValue={event?.venue} maxLength={160} />)}
        {field("location", "Area or address", <input {...control("location")} defaultValue={event?.location} maxLength={160} />)}
        {field("price", "Price (BDT)", <input {...control("price")} inputMode="decimal" defaultValue={event?.price} maxLength={13} />)}
        {field("capacity", "Seats or guest capacity", <input {...control("capacity")} type="number" min={1} max={1000000} step={1} defaultValue={event?.capacity} />)}
        {field("description", "Description", <textarea {...control("description")} rows={6} defaultValue={event?.description} maxLength={4000} />, true)}
        {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error.fields.revision ?? error.message}</p>}
        {saved && <p role="status" className="text-sm font-medium text-forest sm:col-span-2">Changes submitted for review.</p>}
        <div className="sm:col-span-2">
          <button className={organizerSaveClass}>{busy ? "Submitting…" : event ? "Save for review" : "Submit for review"}</button>
        </div>
      </fieldset>
    </form>
  );
}
