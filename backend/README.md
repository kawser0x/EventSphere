# EventSphere API

EventSphere serves the Bangladesh market. Prices are in BDT and event times are presented in `Asia/Dhaka`.

## Run locally

Use 64-bit PHP 8.2 or newer with the `pdo_mysql`, `mbstring`, and `fileinfo` extensions, Composer 2, and MySQL 8. Create an empty UTF-8 (`utf8mb4`) database and a database user with access to it. From the backend directory, copy `.env.example` to `.env` and set the `DB_*` variables.

```sh
composer install
composer migrate
composer seed
composer serve
```

The seed command is for local development. It adds nine sample listings across Dhaka, Chattogram, Rajshahi, and Sylhet. Production web servers should use `public/` as the document root.

Set `CORS_ALLOWED_ORIGINS` to a comma-separated list of frontend origins, including their scheme and port where applicable. Process environment variables take precedence over `.env`.

## Public endpoints

| Endpoint | Response |
|---|---|
| `GET /api/v1/health` | API status and Bangladesh market settings. |
| `GET /api/v1/events` | Approved events from approved organizers. Supports `q`, `category`, `location`, `max_price`, `date_from`, `date_to`, `group_size`, `min_rating`, `sort`, `featured=1`, `page`, and `per_page`. Pagination defaults to 12 with a maximum of 50. |
| `GET /api/v1/events/{id}` | An approved event, looked up by numeric ID or slug. |
| `GET /api/v1/events/{slug}/cover/{revision}` | Cover image for the current approved revision. |
| `GET /api/v1/events/{id}/availability` | Ticket inventory or the earliest service date. Use `date=YYYY-MM-DD` to check a service day. |
| `GET /api/v1/events/{id}/reviews` | Published reviews for a public listing and the organizer’s average rating and review count. Accepts `page`. |
| `GET /api/v1/organizers/{slug}` | Approved organizer’s business name, district, specialty, bio, and paginated published listings and reviews. Accepts independent `event_page` and `review_page` parameters. |

Try [the health endpoint](http://127.0.0.1:8080/api/v1/health) or [the event list filtered by location and price](http://127.0.0.1:8080/api/v1/events?location=Dhaka&max_price=2000).

Event prices are decimal strings in BDT. The database stores event times in UTC, and the API returns ISO 8601 timestamps with the Dhaka offset. A list response includes `data` and `meta` with `page`, `per_page`, `total`, and `total_pages`.

Date filters use inclusive `YYYY-MM-DD` days in Dhaka time. A bounded service search looks for at least one bookable day in the range. Group size checks available tickets or the service guest limit. `min_rating` accepts a whole number from 1 to 5. Sort orders are `date_asc` (default), `price_asc`, and `rating_desc`. Unrated organizers follow rated organizers in rating order.

## Protected endpoints

Run the [Next.js authentication migration](../frontend/README.md) against the shared database. Configure `JWT_ISSUER` to match the frontend’s `BETTER_AUTH_URL`. Set `JWT_AUDIENCE` to the same value on both apps and set `JWKS_URL` to the Better Auth `/api/auth/jwks` URL reachable from PHP. Use HTTPS outside local development.

Send a Better Auth JWT in the `Authorization: Bearer <token>` header. The API verifies the RS256 signature, issuer, audience, and expiry, then reads the current user and session from MySQL.

| Endpoint | Access |
|---|---|
| `GET /api/v1/me` | Active customer, organizer, or admin session. Returns the user’s ID, name, email, and current role. |
| `POST /api/v1/bookings` | Customer. Creates a pending request. Send JSON `event_id`, `quantity`, and `service_date` for service packages. Supports an optional listing `revision` and `request_id` UUID for safe retries. |
| `GET /api/v1/bookings/me` | Customer. Their paginated booking history. |
| `GET /api/v1/customer/dashboard` | Customer. Their booking and saved event counts, upcoming confirmed bookings, and five most recent bookings. |
| `POST /api/v1/customer/profile/image` | Customer. Upload multipart `image` to replace their profile photo. Accepts JPEG, PNG, or WebP up to 3 MB. |
| `PATCH /api/v1/bookings/{id}/cancel` | Customer. Withdraws a pending request or cancels a confirmed booking before its scheduled start. |
| `GET /api/v1/organizer/bookings` | Organizer. Paginated bookings on their listings. |
| `PATCH /api/v1/organizer/bookings/{id}/confirm` | Listing owner. Confirms a pending request for an approved listing before its scheduled start. |
| `PATCH /api/v1/organizer/bookings/{id}/reject` | Listing owner. Rejects a pending request and releases its reserved seats or date. |
| `PATCH /api/v1/organizer/bookings/{id}/complete` | Approved organizer. Completes a confirmed booking on their listing once its scheduled time arrives. |
| `GET /api/v1/admin/bookings` | Admin. Paginated booking overview. |
| `GET /api/v1/reviews/booking/{id}` | Customer. Returns their booking’s eligibility and current review. |
| `POST /api/v1/reviews` | Customer. Reviews their completed `booking_id` with `rating` (overall), `rating_quality`, `rating_behavior`, and `rating_value` from 1 to 5, plus an optional `comment` up to 1,000 characters. |
| `PATCH /api/v1/reviews/{id}` | Review author. Send the current `revision`, all four ratings, and optional `comment`. |
| `DELETE /api/v1/reviews/{id}` | Review author. Send the current `revision` to remove the review. |
| `GET /api/v1/admin/reviews` | Admin. Lists reviews by `status` (`published` or `hidden`) and `page`. |
| `PATCH /api/v1/admin/reviews/{id}/status` | Admin. Send `revision` and `status` (`hidden` or `published`). Hiding requires a `reason` of up to 500 characters. |
| `GET /api/v1/saved-events` | Customer. Their saved listings, with `page` pagination. |
| `GET /api/v1/saved-events/{id}` | Customer. Returns whether they saved the listing. |
| `POST /api/v1/saved-events/{id}`, `DELETE /api/v1/saved-events/{id}` | Customer. Saves a published listing or removes their bookmark. |
| `GET /api/v1/admin/stats` | Active admin session. Returns counts of registered users and pending events and organizers. |
| `GET /api/v1/organizer/application` | Organizer. Returns the current application, its document metadata and category list, district options, and the owner's logo preview path. |
| `POST /api/v1/organizer/application` | Organizer. Submits a multipart form for a new or rejected application. Supply business name, phone, district, address, one or more `category_specializations[]`, and at least one of `documents[trade_license]` and `documents[business_proof]`. |
| `PATCH /api/v1/organizer/profile` | Approved organizer. Accepts JSON with any of `phone`, `category_specializations` (a nonempty array), and `bio` (up to 600 characters). Send an empty string or `null` to clear the bio. |
| `POST /api/v1/organizer/images/{kind}` | Organizer. Upload multipart `image` for `logo` or `profile`. Accepts JPEG, PNG, or WebP up to 3 MB. The logo becomes public with the approved organizer profile. |
| `GET /api/v1/organizer/images/{key}` | Image owner. Returns the uploaded logo or profile image. |
| `GET /api/v1/organizer/dashboard` | Organizer. Returns their listing counts and up to five recent listings. |
| `GET /api/v1/organizer/events` | Organizer. Lists only their listings with `page` pagination, district choices, and verification eligibility. |
| `GET /api/v1/organizer/events/{id}` | Listing owner. Returns the listing and its current `revision`. |
| `POST /api/v1/organizer/events` | Approved organizer. Creates a pending listing. Send its title, description, category, type, `event_date` as `YYYY-MM-DDTHH:mm` in Dhaka time, venue, district, location, BDT price as a decimal string, and capacity. |
| `PATCH /api/v1/organizer/events/{id}` | Approved owner. Sends the full listing fields and current `revision`. An edit sends the listing back to review and keeps its slug. |
| `DELETE /api/v1/organizer/events/{id}` | Approved owner. Sends JSON with the current `revision` and marks the listing cancelled. |
| `POST /api/v1/organizer/events/{id}/cover` | Approved owner. Multipart `cover` (JPEG, PNG, or WebP up to 3 MB) and current `revision`. Sends the listing back to review. |
| `GET /api/v1/organizer/events/{id}/cover` | Listing owner. Previews the cover before or after publication. |
| `GET /api/v1/admin/events` | Admin. Lists events by `status`, `q`, and `page`. Defaults to pending. Use `status=all` for events in every state. |
| `GET /api/v1/admin/events/organizers` | Admin. Lists verified organizers for a new listing. Supports `q`, `page`, and exact organizer profile `id`. |
| `POST /api/v1/admin/events` | Admin. Creates a pending listing using the organizer listing fields and the verified organizer's profile `organizer_id`. |
| `GET /api/v1/admin/events/{id}` | Admin. Reads any listing, including its current `revision`. |
| `PUT /api/v1/admin/events/{id}` | Admin. Updates listing fields using the current `revision`. The listing keeps its existing approval status. Booking terms are locked while reservations depend on them. |
| `DELETE /api/v1/admin/events/{id}` | Admin. Sends the current `revision` and marks the listing cancelled. Pending and confirmed bookings are cancelled in the same transaction. |
| `PATCH /api/v1/admin/events/{id}/status` | Admin. Sends `revision` and `status` of `approved` or `rejected`. Rejection requires a `reason` of up to 500 characters. |
| `GET /api/v1/admin/events/{id}/cover` | Admin. Previews a cover during review. |
| `POST /api/v1/admin/events/{id}/cover` | Admin. Replaces the cover using a multipart `cover` and the current `revision`. |
| `GET /api/v1/organizer/documents/{id}/url` | Document owner or admin. Issues a private download path valid for two minutes. |
| `GET /api/v1/files/{token}` | The same authenticated user who requested the path. Downloads the document as an attachment. |
| `GET /api/v1/admin/organizers` | Admin. Lists submitted applications by `status` (default `pending`) and `page`. |
| `PATCH /api/v1/admin/organizers/{id}/status` | Admin. Send JSON with `status` (`approved` or `rejected`) and a `document_id` from the pending submission. Rejection requires a `reason` up to 500 characters. A decision on a stale submission returns `409`. |

Invalid or revoked sessions return `401`. Banned accounts and insufficient roles return `403`.
Listing updates, cancellations, and decisions on an older revision return `409`. Completed and cancelled listings are read-only for organizers. Older reviews keep their overall rating and comment, with null values for unavailable detailed ratings.
Event covers are stored in MySQL. Set `max_allowed_packet` above the 3 MB upload limit. Public responses serve only the current approved cover.

## Blogs

| Endpoint | Access |
|---|---|
| `GET /api/v1/blogs` | Public. Post previews with author, date, and comment count. Supports `page`. |
| `GET /api/v1/blogs/{id}` | Public. Full post and paginated comments. Supports `page` for comments. |
| `GET /api/v1/blogs/me` | Signed-in author. Their published posts and total count. Supports `page`. |
| `GET /api/v1/admin/blogs/authors` | Admin. Total published posts and paginated counts by author. Supports `page`. |
| `POST /api/v1/blogs` | Signed-in customer, organizer, or admin. Send `title`, `body`, and an optional `request_id` UUID for retries. |
| `PATCH /api/v1/blogs/{id}` | Post author. Send `title`, `body`, and the current `revision`. |
| `DELETE /api/v1/blogs/{id}` | Post author or admin. Send the current `revision`. Its comments are deleted with the post. |
| `POST /api/v1/blogs/{id}/comments` | Signed-in customer, organizer, or admin. Send `body` and an optional `request_id` UUID for retries. |

Post titles accept up to 160 characters, posts up to 12,000, and comments up to 2,000. Edits and deletions using an old revision return `409`.

## Booking rules

The API calculates BDT prices from the approved listing. Tickets are priced per seat and use the published time in Dhaka. Services use the package price and reserve a future Dhaka calendar day at or after the listed date. A service listing can have one active reservation per date.

New bookings start pending and hold inventory until the organizer decides. Rejection and cancellation release the hold. Inventory changes serialize on the listing row. Cancelling a listing cancels its pending and confirmed bookings in the same transaction. While a pending, confirmed, or completed booking exists, the listing's type, schedule, venue, location, price, and capacity are locked. Booking records preserve the requested schedule and price. The approval migration preserves existing bookings and their statuses.

## Reviews and saved events

Each completed booking can be reviewed once. Authors can edit or remove their review. Removal clears the rating and comment and retains a record that the booking was reviewed. An admin can hide a review with a reason and later restore it. Hidden reviews stay hidden after an edit and are excluded from public lists and ratings. Changes to an older revision return `409`.

A bookmark is unique to a customer and listing. When a saved listing becomes unavailable, the customer can still remove the bookmark from their list.

### Event recommendations

`POST /api/v1/ai/recommendations` requires an active customer or organizer session. Send `date` (`YYYY-MM-DD` in Dhaka), `category`, `group_size`, and `budget` (total BDT). `location` and `preferences` are optional. For `event_type: "service"`, the category and budget can be omitted to check venue or package availability. Ticket budgets cover the whole group. Service budgets cover the flat package price.

The default date mode searches the requested day. Use `date_mode: "by"` to search through the date inclusively. Each result includes its `booking_date`, the event day for a ticket or the earliest free date in the window for a service package.

Each match contains the published `event`, the `estimated_total`, and a `reason`. Set `event_type` to `service` for packages or `ticketed` for ticketed events. With `budget_alternatives: true`, an empty within-budget search can return the lowest-priced available matches above budget for the same date, group, category, and location. These results include `over_budget_by` and `meta.match: "budget_alternatives"`.

`meta.source` is `ai` for Gemini rankings or `catalog` for database results. The API returns up to five matches. A valid search uses one of ten requests per customer per UTC clock hour. A `429` response includes `Retry-After` in seconds.

Run the database migrations before using this endpoint. To enable AI ranking, set `GEMINI_API_KEY` in the backend environment and restart the PHP server if it inherits environment values at startup. `GEMINI_MODEL` defaults to `gemini-3.1-flash-lite`. The API sends the search preferences and public listing facts for at most 20 matches to Gemini. Catalog ranking is available immediately and also handles provider errors or invalid ranking responses. [Gemini structured output documentation](https://aistudio.google.com/docs/structured-output)

## Organizer documents

Set `FILE_SIGNING_SECRET` to a random value of at least 32 characters. For example, generate one with `php -r "echo bin2hex(random_bytes(32));"` and save it in the backend's ignored `.env` file. The API stores PDF, JPEG, and PNG uploads in `storage/private/` by default. Set `PRIVATE_STORAGE_PATH` to a directory outside `public/` if you use a separate private volume. Give the PHP process access and keep the volume outside web server static routes.

Each document may be up to 5 MB. For deployed PHP and reverse proxies, set `upload_max_filesize=5M` and allow a request body of at least 12 MB. The local `composer serve` command sets the PHP limits.
