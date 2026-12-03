export const eventCategories = [
  { id: "birthday", name: "Birthday", symbol: "✦" },
  { id: "wedding", name: "Wedding", symbol: "♡" },
  { id: "concert", name: "Concert", symbol: "♫" },
  { id: "corporate", name: "Corporate", symbol: "▤" },
  { id: "cultural", name: "Cultural", symbol: "◇" },
  { id: "others", name: "Others", symbol: "···" },
] as const;

export type EventCategory = (typeof eventCategories)[number];

export const eventSorts = {
  date_asc: "Date · earliest first",
  price_asc: "Price · lowest first",
  rating_desc: "Organizer rating · highest first",
} as const;

export type EventSort = keyof typeof eventSorts;

export type CatalogEvent = {
  id: string;
  slug: string;
  title: string;
  category: EventCategory["id"];
  type: "ticketed" | "service";
  date: string;
  venue: string;
  location: string;
  price: string;
  capacity: number;
  revision: number;
  organizer: string;
  organizerSlug: string;
  organizerRating?: number | null;
  organizerReviewCount?: number;
  description: string;
  image: string;
  imageAlt: string;
  uploadedCover?: boolean;
};

export function categoryName(id: CatalogEvent["category"]) {
  return eventCategories.find((category) => category.id === id)?.name ?? id;
}

const timeZone = "Asia/Dhaka";
const shortDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone });
const fullDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone });
const eventTime = new Intl.DateTimeFormat("en-GB", { timeStyle: "short", hour12: true, timeZone });
const taka = new Intl.NumberFormat("en-BD");

export function formatEventDate(date: string, long = false) {
  return (long ? fullDate : shortDate).format(new Date(date));
}

export function formatEventTime(date: string) {
  return eventTime.format(new Date(date));
}

export function formatEventPrice(amount: string) {
  const [whole, fraction = ""] = amount.split(".");
  const decimals = fraction.replace(/0+$/, "");
  return `৳${taka.format(BigInt(whole))}${decimals ? `.${decimals}` : ""}`;
}
