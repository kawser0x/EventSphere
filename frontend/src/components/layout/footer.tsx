import Link from "next/link";
import { eventCategories } from "@/features/events/catalog";
import { Brand } from "./brand";

const sectionStyles = "scroll-mt-24 rounded-sm target:outline-1 target:outline-offset-8 target:outline-citrus";
const headingStyles = "mb-4 text-sm font-semibold text-on-brand";

export function Footer() {
  return (
    <footer className="bg-brand-deep text-on-brand/80">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid gap-x-10 gap-y-9 py-11 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_0.85fr] lg:py-14">
          <div>
            <Brand onDark />
            <p className="mt-4 max-w-64 text-sm leading-6">
              A marketplace for events and event services that fit your date, guest count, and budget.
            </p>
          </div>

          <section>
            <h2 className={headingStyles}>
              <Link href="/#how-it-works" className="rounded-sm underline-offset-4 hover:text-citrus hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-citrus">
                How it works
              </Link>
            </h2>
            <p className="max-w-64 text-sm leading-6">
              Choose an event or package, book your seats or guest count, and review your organizer after the event.
            </p>
          </section>

          <section id="for-organizers" tabIndex={-1} className={sectionStyles}>
            <h2 className={headingStyles}>For organizers</h2>
            <p className="max-w-64 text-sm leading-6">
              Submit your business details for verification before publishing events or service packages.
            </p>
          </section>

          <section id="event-categories" tabIndex={-1} className={sectionStyles}>
            <h2 className={headingStyles}>Event categories</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {eventCategories.map(({ id, name }) => (
                <li key={id}>
                  <Link
                    href={`/explore?category=${id}`}
                    className="rounded-sm underline-offset-4 hover:text-citrus hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-citrus"
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-sage/25 py-5 text-xs sm:text-sm">
          <small className="text-xs sm:text-sm">© {new Date().getFullYear()} EventSphere</small>
          <a
            href="#site-top"
            className="inline-flex shrink-0 items-center gap-2 rounded-md font-medium text-on-brand outline-offset-4 hover:text-citrus focus-visible:outline-2 focus-visible:outline-citrus"
          >
            Back to top <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
