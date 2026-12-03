"use client";

import { useState, useTransition, type FormEvent } from "react";
import { eventCategories } from "@/features/events/catalog";
import { EventCard } from "@/features/events/event-card";
import { catalogEventFromApi, type ApiEvent } from "@/features/events/event-data";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";

type Preferences = Record<"date" | "group_size" | "budget" | "category" | "location" | "preferences", string>;
type Matches = {
  data: { event: ApiEvent; estimated_total: string; reason: string }[];
  meta: { source: "ai" | "catalog" };
};

const fields = ["date", "group_size", "budget", "category", "location", "preferences"] as const;

export function RecommendationForm({ apiBase, today }: { apiBase: string; today: string }) {
  const [busy, startTransition] = useTransition();
  const [failure, setFailure] = useState<{ message: string; fields: Record<string, string> } | null>(null);
  const [result, setResult] = useState<{ matches: Matches; preferences: Preferences } | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const body = new FormData(event.currentTarget);
    const preferences = Object.fromEntries(fields.map((field) => [field, String(body.get(field) ?? "").trim()])) as Preferences;
    setFailure(null);
    setResult(null);
    startTransition(async () => {
      try {
        const response = await requestAccountApi(apiBase, "ai/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(preferences),
        });
        const matches: Matches = await response.json();
        setResult({ matches, preferences });
      } catch (error) {
        setFailure(error instanceof AccountRequestError
          ? { message: error.message, fields: error.fields }
          : { message: "We couldn’t get recommendations. Try again.", fields: {} });
      }
    });
  }

  function fieldError(field: keyof Preferences) {
    const message = failure?.fields[field];
    return message ? <span id={`error-${field}`} className="text-xs font-medium text-red-700">{message}</span> : null;
  }

  function fieldProps(field: keyof Preferences) {
    return { "aria-invalid": Boolean(failure?.fields[field]), "aria-describedby": failure?.fields[field] ? `error-${field}` : undefined };
  }

  const count = result?.matches.data.length ?? 0;

  return (
    <>
      <form onSubmit={submit} method="post" className="mt-5 rounded-2xl border border-line bg-white p-5 shadow-sm shadow-forest/5 sm:p-6">
        <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold">
            Date in Bangladesh
            <input type="date" name="date" min={today} max="9999-12-31" required className={organizerFieldClass} {...fieldProps("date")} />
            {fieldError("date")}
          </label>
          <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold">
            Group size
            <input type="number" name="group_size" min={1} max={1000000} step={1} placeholder="e.g. 4" required className={organizerFieldClass} {...fieldProps("group_size")} />
            {fieldError("group_size")}
          </label>
          <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold">
            Total budget (BDT)
            <input type="number" name="budget" min={0} max={9999999999.99} step="0.01" placeholder="e.g. 5,000" required className={organizerFieldClass} {...fieldProps("budget")} />
            {fieldError("budget")}
          </label>
          <div className="grid min-w-0 content-start gap-1.5 text-sm font-semibold">
            <label htmlFor="recommendation-category">Category</label>
            <select id="recommendation-category" name="category" defaultValue="" required className={organizerFieldClass} {...fieldProps("category")}>
              <option value="" disabled>Choose a category</option>
              {eventCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            {fieldError("category")}
          </div>
          <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold lg:col-span-2">
            Location (optional)
            <input name="location" maxLength={120} placeholder="District or area" className={organizerFieldClass} {...fieldProps("location")} />
            {fieldError("location")}
          </label>
          <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold lg:col-span-2">
            Preferences (optional)
            <textarea name="preferences" rows={2} maxLength={400} placeholder="e.g. Outdoor venue or family-friendly activities" className={organizerFieldClass} {...fieldProps("preferences")} />
            {fieldError("preferences")}
          </label>
        </fieldset>
        <button type="submit" disabled={busy} className={`${organizerSaveClass} mt-4 w-full justify-center sm:w-auto`}>
          {busy ? "Finding matches…" : "Find recommendations"}
        </button>
        {failure && <p role="alert" className="mt-3 text-sm text-red-700">{failure.message}</p>}
      </form>
      <section aria-label="Recommendations" aria-busy={busy} className="mt-6">
        <div aria-live="polite">
          {busy && <p className="text-sm text-moss">Checking listings for your date and budget…</p>}
          {result && !count && <p className="rounded-2xl border border-line bg-white p-5 text-sm text-moss">No available listings match. Try a different date, location, or budget.</p>}
          {result && count > 0 && (
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-semibold tracking-tight">{count} {count === 1 ? "match" : "matches"} for your group</h2>
              <p className="text-sm text-moss">{result.matches.meta.source === "ai" ? "Ranked with Gemini" : "Sorted by organizer rating"}</p>
            </div>
          )}
        </div>
        {result && count > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.matches.data.map((match) => (
              <EventCard key={match.event.id} event={catalogEventFromApi(match.event, apiBase)} recommendation={{
                reason: match.reason, total: match.estimated_total,
                date: result.preferences.date, groupSize: result.preferences.group_size,
              }} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
