"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { formatEventPrice, type CatalogEvent } from "@/features/events/catalog";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { AccountRequestError, requestAccountApi } from "@/lib/account-api-client";
import { bookingStatuses, bookingTotal, type Availability, type Booking } from "./booking";

type DayCheck = { date: string; available: boolean | null };

export function BookingForm({ event, inventory, apiBase, initialDate = "", initialQuantity = "1" }: {
  event: Pick<CatalogEvent, "id" | "type" | "price" | "revision">;
  inventory: Availability;
  apiBase: string;
  initialDate?: string;
  initialQuantity?: string;
}) {
  const router = useRouter();
  const ticketed = event.type === "ticketed";
  const [quantity, setQuantity] = useState(initialQuantity);
  const [date, setDate] = useState(initialDate);
  const [day, setDay] = useState<DayCheck | null>(null);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, startTransition] = useTransition();
  const requestId = useRef<string | null>(null);
  const maximum = ticketed ? inventory.remaining ?? 0 : inventory.capacity;
  const validQuantity = /^[1-9][0-9]*$/.test(quantity) && Number(quantity) <= maximum;
  const checkedDate = !ticketed && date >= (inventory.earliest_date ?? "") ? date : "";
  const checking = Boolean(checkedDate && day?.date !== checkedDate);
  const bookable = ticketed ? inventory.available : checkedDate && day?.date === checkedDate && day.available !== false;

  useEffect(() => {
    if (!checkedDate) return;
    const controller = new AbortController();
    const url = new URL(`events/${event.id}/availability`, apiBase);
    url.searchParams.set("date", checkedDate);

    async function check() {
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Availability check failed");
        const { data }: { data: Availability } = await response.json();
        if (!controller.signal.aborted) setDay({ date: checkedDate, available: data.available });
      } catch {
        if (!controller.signal.aborted) setDay({ date: checkedDate, available: null });
      }
    }

    void check();
    return () => controller.abort();
  }, [apiBase, checkedDate, event.id]);

  function resetRequest() {
    requestId.current = null;
    setError("");
  }

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!bookable || !validQuantity || busy) return;
    setError("");
    requestId.current ??= typeof crypto.randomUUID === "function" ? crypto.randomUUID() : null;

    startTransition(async () => {
      try {
        const response = await requestAccountApi(apiBase, "bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event_id: event.id,
            quantity: Number(quantity),
            service_date: ticketed ? undefined : date,
            revision: event.revision,
            request_id: requestId.current,
          }),
        });
        const { data }: { data: Booking } = await response.json();
        setBooking(data);
        router.refresh();
      } catch (failure) {
        setError(failure instanceof AccountRequestError ? failure.message : "We couldn’t send your booking request. Try again.");
        if (failure instanceof AccountRequestError && failure.status === 409) {
          if (!ticketed && checkedDate) setDay({ date: checkedDate, available: null });
          router.refresh();
        }
      }
    });
  }

  if (booking) {
    return (
      <div className="rounded-xl border border-line bg-cream-shade p-4">
        <p role="status" className="font-semibold">
          {booking.status === "pending" ? "Pending organizer approval" : bookingStatuses[booking.status].label}
        </p>
        <p className="mt-1 text-sm text-moss">Booking #{booking.id} · {formatEventPrice(booking.total_price)}</p>
        <Link href="/dashboard/user/bookings" className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">View my bookings</Link>
      </div>
    );
  }

  if (ticketed && !inventory.available && !error) {
    return <p className="rounded-lg bg-cream-shade px-4 py-3 text-sm text-moss">Tickets are currently unavailable.</p>;
  }

  const total = ticketed ? validQuantity ? bookingTotal(event.price, Number(quantity)) : null : event.price;

  return (
    <form method="post" onSubmit={submit}>
      <fieldset disabled={busy} className="space-y-3">
        {!ticketed && (
          <label className="grid gap-1.5 text-sm font-semibold">
            Service date
            <input type="date" name="service_date" required value={date}
              min={inventory.earliest_date ?? undefined} className={organizerFieldClass}
              onChange={(input) => { setDate(input.target.value); setDay(null); resetRequest(); }} />
          </label>
        )}
        {!ticketed && checkedDate && (
          <p role="status" className="text-sm text-moss">
            {checking ? "Checking availability…" : day?.available === true ? "This date is available."
              : day?.available === false ? "This date is unavailable." : "Availability will be checked when you submit."}
          </p>
        )}
        <label className="grid gap-1.5 text-sm font-semibold">
          {ticketed ? "Tickets" : "Guests"}
          <input type="number" name="quantity" min={1} max={maximum} step={1} required value={quantity}
            className={organizerFieldClass}
            onChange={(input) => { setQuantity(input.target.value); resetRequest(); }} />
        </label>
        {ticketed && inventory.available && <p className="text-xs text-moss">{maximum} {maximum === 1 ? "seat" : "seats"} available</p>}
        {total !== null && (
          <div className="flex flex-wrap items-center justify-between gap-1 border-t border-line pt-3 text-sm">
            <span>Total</span><strong className="text-lg wrap-anywhere">{formatEventPrice(total)}</strong>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <p className="text-sm text-moss">The organizer will review your request before confirming the booking.</p>
        <button disabled={!bookable || !validQuantity || busy} className={`${organizerSaveClass} w-full justify-center`}>
          {busy ? "Sending request…" : "Request booking"}
        </button>
      </fieldset>
    </form>
  );
}
