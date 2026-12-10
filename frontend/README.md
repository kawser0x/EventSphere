This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Install dependencies with `npm ci` and start the [EventSphere PHP API](../backend/README.md) with its database migrated and seeded. Home, Explore, and Event Details read from that API.

The default API URL is `http://127.0.0.1:8080/api/v1`. To use another origin, set `EVENTSPHERE_API_URL` to the API base URL, including `/api/v1`. This URL must be reachable from both the Next.js server and the browser. Add the frontend origin to the PHP API's `CORS_ALLOWED_ORIGINS`.

## Authentication setup

Copy `.env.example` to `.env` and set `DB_*` to the same database used by the PHP API. Set `BETTER_AUTH_URL` to the frontend origin and generate a private `BETTER_AUTH_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Run `npm run auth:migrate` to set up the Better Auth tables. The PHP app migrations manage the catalog tables separately.

Email sign-up supports customer and organizer accounts. Create the first administrator with `npm run auth:admin -- --email admin@example.com --name "EventSphere Admin"` and enter the password at the CLI prompt.

The Register and Sign in pages offer Google for Customer and Organizer accounts. New Google accounts use the selected role. Organizers who registered with a password can sign in by email, then connect the Google account with the same email in **Dashboard → Account profile**. To enable Google, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the server environment. Add `http://localhost:3000/api/auth/callback/google` as the local authorized redirect URI in the Google OAuth client, and add the equivalent HTTPS callback for each deployed frontend.

## Organizer verification

Organizers submit business details and at least one proof document from `/dashboard/organizer/verification`. Admins can download the proof and approve or reject submissions at `/dashboard/admin`. The organizer sees the decision in the overview and can replace documents and resubmit from Verification after a rejection. Set up [private document storage](../backend/README.md#organizer-documents) before using these forms.

The Organizer Dashboard shows verification status, listing counts, and up to five recent listings belonging to the signed-in organizer. Open **Account** at the bottom of the dashboard sidebar to edit the display name, upload a profile image, or connect Google. The Business Profile page lets organizers upload a logo and, after approval, edit their business phone, event specialties, and description. The approved verification record includes the business name, district, address, and documents.

## Listing publication

An approved organizer can open **Manage listings** in their dashboard to create and edit listings, upload a cover image, or cancel a listing. Dates in the form use Dhaka time. After creating a listing, add a cover from its management page.

Admins use **Manage events** to create a listing for a verified organizer, edit or cancel any listing, and approve or reject submissions. Approval publishes the listing to Explore. A rejected listing shows the review feedback to its owner, and an organizer's edit or cover upload sends it back to review.

## Bookings

Customers can request seats or a future service date from a published listing. New requests appear as **Pending** in **My bookings**, which checks for the organizer's decision while the page is visible. Ticket prices are calculated per seat. Service bookings use the package price and a Dhaka calendar date.

Organizers open **Bookings** in their dashboard to confirm or reject pending requests on their listings. They can mark confirmed bookings completed once their scheduled time arrives. Admins can open **All bookings** to see reservations across the marketplace.

## Blogs

Open **Blogs** in the navigation to read posts. Customers, organizers, and admins can sign in to publish a post or leave a comment. Authors can edit or delete their own posts. Admins can delete any post from its detail page.

Open **Blog posts** from a dashboard to see the published count. Customers and organizers see their posts. Admins see totals and counts for each publishing author.

## Reviews and saved events

Customers can write, edit, or remove a review from a completed booking in **My bookings**. A review includes four 1–5 ratings for the overall experience, organization quality, behavior and professionalism, and value for money. Published reviews and the organizer’s overall rating appear on event pages. From **Review moderation**, an admin can hide a review with a reason or restore it.

Customers can save events from any published event details page and manage them under **Saved events** in their dashboard.

## Explore and organizer profiles

Explore supports Dhaka date ranges, available group size, organizer rating, budget, location, category and keyword filters. Results can be sorted by date, price, or organizer rating. Filter selections and result pages can be shared by URL.

Sign in as a customer or organizer and open **AI ask** in the navigation to find events for a date, group size, category, and total budget. Customers can use **Book now** to carry the group size and service date into the booking form. Organizers can open the result with **View listing**. [Recommendation API setup](../backend/README.md#event-recommendations)

The organizer link on a published event opens the verified business’s public profile, published listings, and verified-booking reviews.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
