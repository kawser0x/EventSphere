export const eventCategories = [
  { id: "birthday", name: "Birthday", symbol: "✦" },
  { id: "wedding", name: "Wedding", symbol: "♡" },
  { id: "concert", name: "Concert", symbol: "♫" },
  { id: "corporate", name: "Corporate", symbol: "▤" },
  { id: "cultural", name: "Cultural", symbol: "◇" },
  { id: "others", name: "Others", symbol: "···" },
] as const;

export type EventCategory = (typeof eventCategories)[number];

export type CatalogEvent = {
  id: string;
  title: string;
  category: EventCategory["id"];
  type: "ticketed" | "service";
  date: string;
  venue: string;
  location: string;
  price: number;
  capacity: number;
  organizer: string;
  description: string;
  image: string;
  imageAlt: string;
  featured?: boolean;
};

export const events: readonly CatalogEvent[] = [
  {
    id: "dhaka-open-air",
    title: "Dhaka Open Air",
    category: "concert",
    type: "ticketed",
    date: "2026-12-12T18:00:00+06:00",
    venue: "Lakeside Grounds",
    location: "Hatirjheel, Dhaka",
    price: 1200,
    capacity: 800,
    organizer: "Open Stage Collective",
    description:
      "Spend an evening outdoors with live sets from local indie and alternative musicians. Entry is per person. The grounds include standing space near the stage and a quieter area farther back.",
    image: "/images/events/open-air.webp",
    imageAlt: "An outdoor concert crowd beneath violet and amber stage lights",
    featured: true,
  },
  {
    id: "the-garden-wedding",
    title: "The Garden Wedding",
    category: "wedding",
    type: "service",
    date: "2026-12-18T16:30:00+06:00",
    venue: "The Palm Courtyard",
    location: "Uttara, Dhaka",
    price: 85000,
    capacity: 150,
    organizer: "Courtyard Celebrations",
    description:
      "An outdoor wedding package with a floral ceremony arch, guest seating, ambient lighting, and on-site coordination. The flat package price covers the setup for up to 150 guests.",
    image: "/images/events/garden-wedding.webp",
    imageAlt: "A garden wedding aisle leading to a flower-covered arch",
    featured: true,
  },
  {
    id: "dhaka-design-forum",
    title: "Dhaka Design Forum",
    category: "corporate",
    type: "ticketed",
    date: "2026-12-20T10:00:00+06:00",
    venue: "The Assembly Hall",
    location: "Gulshan, Dhaka",
    price: 2500,
    capacity: 240,
    organizer: "Dhaka Design Exchange",
    description:
      "A day of talks and panel discussions about product, architecture, and visual design. Each ticket covers one seat in the auditorium and access to the afternoon networking session.",
    image: "/images/events/design-forum.webp",
    imageAlt: "A conference presenter onstage in front of a seated audience",
    featured: true,
  },
  {
    id: "little-lanterns-birthday",
    title: "Little Lanterns Birthday",
    category: "birthday",
    type: "service",
    date: "2026-12-22T15:30:00+06:00",
    venue: "The Lantern Garden",
    location: "Dhanmondi, Dhaka",
    price: 22000,
    capacity: 40,
    organizer: "Little Lanterns Events",
    description:
      "A garden birthday package with a decorated cake table, balloon setup, and hosted party games. The package is sized for up to 40 guests.",
    image: "/images/events/little-lanterns.webp",
    imageAlt: "A birthday cake and pastel balloons at a garden party",
  },
  {
    id: "old-dhaka-heritage-walk",
    title: "Old Dhaka Heritage Walk",
    category: "cultural",
    type: "ticketed",
    date: "2026-12-26T09:00:00+06:00",
    venue: "Riverside Meeting Point",
    location: "Old Dhaka, Dhaka",
    price: 650,
    capacity: 24,
    organizer: "Dhaka on Foot",
    description:
      "Join a small guided walk through the historic lanes of Old Dhaka. The route includes stops to learn about local architecture, community life, and the riverfront. Wear comfortable shoes.",
    image: "/images/events/heritage-walk.webp",
    imageAlt: "A small walking group passing aged buildings in an Old Dhaka lane",
  },
  {
    id: "coffee-and-clay-weekend",
    title: "Coffee & Clay Weekend",
    category: "others",
    type: "ticketed",
    date: "2027-01-02T11:00:00+06:00",
    venue: "Earth & Ember Studio",
    location: "Banani, Dhaka",
    price: 1800,
    capacity: 16,
    organizer: "Earth & Ember Studio",
    description:
      "Learn a few hand-building techniques and shape a small cup at this beginner-friendly ceramics session. Clay, tools, and one coffee are included in each ticket.",
    image: "/images/events/coffee-clay.webp",
    imageAlt: "Hands shaping a clay cup beside handmade ceramics and coffee",
  },
];

export function findEvent(id: string) {
  return events.find((event) => event.id === id);
}

export function categoryName(id: CatalogEvent["category"]) {
  return eventCategories.find((category) => category.id === id)?.name ?? id;
}

export function filterEvents({
  query,
  category,
  maxPrice,
}: {
  query: string;
  category: EventCategory["id"] | undefined;
  maxPrice: number | undefined;
}) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);

  return events.filter((event) => {
    if (category && event.category !== category) return false;
    if (maxPrice !== undefined && event.price > maxPrice) return false;

    const text = [
      event.title,
      categoryName(event.category),
      event.venue,
      event.location,
      event.organizer,
      event.description,
    ].join(" ").toLowerCase();

    return terms.every((term) => text.includes(term));
  });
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

export function formatEventPrice(amount: number) {
  return `৳${taka.format(amount)}`;
}
