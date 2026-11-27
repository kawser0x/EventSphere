# EventSphere API

EventSphere serves the Bangladesh market. Prices are in BDT and event times are presented in `Asia/Dhaka`.

## Run locally

Use 64-bit PHP 8.2 or newer with the `pdo_mysql` extension, Composer 2, and MySQL 8. Create an empty UTF-8 (`utf8mb4`) database and a database user with access to it. From the backend directory, copy `.env.example` to `.env` and set the `DB_*` variables.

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
| `GET /api/v1/events` | Approved events from approved organizers, sorted by event date and ID. Supports `q`, `category`, `location`, `max_price`, `featured=1`, `page`, and `per_page`. Pagination defaults to 12 with a maximum of 50. |
| `GET /api/v1/events/{id}` | An approved event, looked up by numeric ID or slug. |

Try [the health endpoint](http://127.0.0.1:8080/api/v1/health) or [the event list filtered by location and price](http://127.0.0.1:8080/api/v1/events?location=Dhaka&max_price=2000).

Event prices are decimal strings in BDT. The database stores event times in UTC, and the API returns ISO 8601 timestamps with the Dhaka offset. A list response includes `data` and `meta` with `page`, `per_page`, `total`, and `total_pages`.

## Protected endpoints

Run the [Next.js authentication migration](../frontend/README.md) against the shared database. Configure `JWT_ISSUER` to match the frontend’s `BETTER_AUTH_URL`. Set `JWT_AUDIENCE` to the same value on both apps and set `JWKS_URL` to the Better Auth `/api/auth/jwks` URL reachable from PHP. Use HTTPS outside local development.

Send a Better Auth JWT in the `Authorization: Bearer <token>` header. The API verifies the RS256 signature, issuer, audience, and expiry, then reads the current user and session from MySQL.

| Endpoint | Access |
|---|---|
| `GET /api/v1/me` | Active customer, organizer, or admin session. Returns the user’s ID, name, email, and current role. |
| `GET /api/v1/admin/stats` | Active admin session. Returns counts of registered users and pending events and organizers. |

Invalid or revoked sessions return `401`. Banned accounts and insufficient roles return `403`.
