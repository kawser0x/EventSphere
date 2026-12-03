export type BookingStatus = "confirmed" | "completed" | "cancelled";

export type Booking = {
  id: string;
  event_id: string;
  event_slug: string;
  event_title: string;
  event_type: "ticketed" | "service";
  organizer_name: string;
  customer_name: string;
  quantity: number;
  total_price: string;
  starts_at: string;
  status: BookingStatus;
  is_public: boolean;
  can_cancel: boolean;
  can_complete: boolean;
  cancellation_reason: string | null;
};

export type Availability = {
  type: Booking["event_type"];
  capacity: number;
  earliest_date: string | null;
  available: boolean | null;
  remaining: number | null;
};

export const bookingStatuses = {
  confirmed: { label: "Confirmed", style: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  completed: { label: "Completed", style: "border-line bg-cream-shade text-forest" },
  cancelled: { label: "Cancelled", style: "border-red-200 bg-red-50 text-red-800" },
} as const;

export function bookingTotal(price: string, quantity: number) {
  const [whole, fraction = ""] = price.split(".");
  const paisa = BigInt(100);
  const total = (BigInt(whole) * paisa + BigInt(fraction.padEnd(2, "0"))) * BigInt(quantity);
  return `${total / paisa}.${String(total % paisa).padStart(2, "0")}`;
}
