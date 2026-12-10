import Image from "next/image";
import Link from "next/link";
import { getSession } from "@/lib/auth-session";

const cities = ["Dhaka", "Chattogram", "Rajshahi", "Sylhet"];

const bookingSteps = [
  { title: "Find an event", description: "Browse tickets and service packages by category or location." },
  { title: "Check the details", description: "Review the venue, price, organizer profile, and availability for your group." },
  { title: "Book your event", description: "Choose tickets for your group, or select a service date and enter your guest count." },
];

const sectionTitle = "text-2xl font-semibold tracking-tight sm:text-3xl";
const actionClass = "inline-flex w-fit items-center gap-3 rounded-full px-5 py-3 text-sm font-semibold outline-offset-4 transition-colors focus-visible:outline-2";

export async function HomeSections() {
  const session = await getSession().catch(() => null);
  const organizer = session?.user.role === "organizer";

  return (
    <>
      <section aria-labelledby="cities-title">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h2 id="cities-title" className={sectionTitle}>Explore by city</h2>
          <Link href="/explore" className="rounded-sm text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
            Browse all locations <span aria-hidden="true">→</span>
          </Link>
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cities.map((city) => (
            <li key={city}>
              <Link href={{ pathname: "/explore", query: { location: city } }}
                className="group flex h-full items-center justify-between gap-2 rounded-2xl border border-line bg-cream-shade px-4 py-4 text-sm font-semibold outline-offset-4 transition-colors hover:border-sage hover:bg-surface focus-visible:outline-2 sm:px-5 sm:text-lg">
                {city}
                <span aria-hidden="true" className="shrink-0 text-moss motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="how-it-works" aria-labelledby="booking-steps-title" tabIndex={-1} className="scroll-mt-28 rounded-sm">
        <h2 id="booking-steps-title" className={sectionTitle}>How booking works</h2>
        <ol role="list" className="mt-5 grid divide-y divide-line rounded-[1.5rem] border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {bookingSteps.map(({ title, description }, index) => (
            <li key={title} className="flex items-start gap-4 p-5 sm:flex-col sm:gap-3 sm:p-6">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-citrus text-sm font-semibold text-on-citrus">{index + 1}</span>
              <div>
                <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-moss">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="home-ai-title" className="grid items-center gap-6 rounded-[1.75rem] bg-brand-deep p-6 text-on-brand sm:p-9 lg:grid-cols-[1fr_0.85fr] lg:gap-12 lg:p-12">
        <div>
          <h2 id="home-ai-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Find a match with AI Ask</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-on-brand/85 sm:text-base">
            Share your date, guest count, and budget in a chat to find available events and packages.
          </p>
          <Link href="/recommendations" className={`${actionClass} mt-5 bg-citrus text-on-citrus hover:bg-citrus-hover focus-visible:outline-citrus`}>
            Open AI Ask <span aria-hidden="true">→</span>
          </Link>
        </div>
        <figure className="rounded-2xl border border-sage/30 bg-white/8 p-5 sm:p-6">
          <figcaption className="text-sm font-semibold text-citrus">Example question</figcaption>
          <blockquote className="mt-2 text-lg font-medium leading-snug text-on-brand sm:text-xl">
            “Find a birthday venue in Dhaka on 20 December for 40 guests under ৳25,000.”
          </blockquote>
        </figure>
      </section>

      <section aria-labelledby="home-organizers-title" className="grid overflow-hidden rounded-[1.75rem] border border-line bg-surface md:grid-cols-2">
        <div className="p-6 sm:p-9 lg:p-12">
          <h2 id="home-organizers-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">For event organizers</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-moss sm:text-base">
            Verify your business, publish your events and packages, and manage reservations from your dashboard.
          </p>
          {(organizer || !session) && (
            <Link href={organizer ? "/dashboard/organizer" : "/register?role=organizer"}
              className={`${actionClass} mt-5 bg-brand text-white hover:bg-brand-hover focus-visible:outline-forest`}>
              {organizer ? "Open organizer dashboard" : "Create an organizer account"} <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
        <div className="relative min-h-48 bg-cream-shade">
          <Image src="/images/events/little-lanterns.webp" alt="" fill sizes="(max-width: 767px) 100vw, (max-width: 1280px) 50vw, 592px" className="object-cover" />
        </div>
      </section>
    </>
  );
}
