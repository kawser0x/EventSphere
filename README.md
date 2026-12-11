![EventSphere logo](frontend/public/images/eventsphere-mark.png)

# EventSphere

EventSphere is a Bangladesh-focused marketplace for discovering and booking events and event services. Customers can find concerts, workshops, party venues, and wedding packages by location, date, budget, and group size. Organizers can publish listings and manage reservations. Prices are in BDT and event schedules use Dhaka time.

[Live website](https://eventsphere-bd.onrender.com/) · [Explore events](https://eventsphere-bd.onrender.com/explore) · [Community blogs](https://eventsphere-bd.onrender.com/blogs) · [API health](https://eventsphere-bd-api.onrender.com/api/v1/health)

## Features

| Role | What you can do |
| --- | --- |
| Customer | Explore and save listings, ask AI Ask for recommendations, request a booking, track its status, and review completed bookings. |
| Organizer | Submit verification documents, maintain a business profile, manage listings and reservations, and use AI Ask to draft descriptions and planning checklists. |
| Admin | Review verification applications, create and manage listings, oversee bookings, moderate reviews, and remove blog posts. |

- The home page shows recent community posts. Signed-in customers, organizers, and admins can publish and comment. Authors can edit or delete their own posts.
- Booking requests start **Pending**. Organizers confirm or reject them. Customers can leave a verified review after a completed booking.
- Customer and organizer accounts support email and password or Google sign-in. The site offers light and dark themes.

## Project structure

| Directory | Stack and responsibility |
| --- | --- |
| [`frontend/`](frontend/) | Next.js App Router, TypeScript, Tailwind CSS, and Better Auth. Runs the website and handles sign-in. |
| [`backend/`](backend/) | PHP, Slim, Composer, and Phinx. Provides the REST API and manages application database migrations. |

Both services use the same MySQL-compatible database. The live deployment uses MariaDB Cloud and runs both services on Render.

## Run locally

Install Node.js 22 or newer, npm, PHP 8.2 or newer, Composer 2, and MySQL 8. Enable the PHP extensions required by [the backend](backend/composer.json), along with `mbstring` and `fileinfo`. Create an `eventsphere` database and a database user with access to it.

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`. Set the `DB_*` values in both files to the same local database. Generate separate secrets for `BETTER_AUTH_SECRET` in the frontend and `FILE_SIGNING_SECRET` in the backend. You can run this command once for each secret.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

### API

```sh
cd backend
composer install
composer migrate
composer serve
```

The API runs at `http://127.0.0.1:8080/api/v1`. To add sample listings to a local database, run `composer seed` from `backend/`.

### Website

In another terminal, from the repository root:

```sh
cd frontend
npm ci
npm run auth:migrate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The default CORS, JWT, and API URLs in the example files match this setup. To create the first local admin, run `npm run auth:admin -- --email admin@example.com --name "EventSphere Admin"` and enter a password at the prompt.

### Google sign-in and recommendations

Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the frontend environment. Add `http://localhost:3000/api/auth/callback/google` and `https://eventsphere-bd.onrender.com/api/auth/callback/google` to the authorized redirect URIs for the environments you use.

Set `GEMINI_API_KEY` in the backend to enable Gemini ranking for customer recommendations. The catalog can still return matches without the key. Keep credentials in ignored `.env` files or the hosting provider's environment settings.

## Deployment

The Render services track `main`. A push that changes files under `frontend/` triggers a frontend deploy. Changes under `backend/` trigger a backend deploy. The frontend runs the Better Auth migrations at startup, and the backend Docker service runs the Phinx migrations before Apache starts.

Configure each service with its own environment variables and the shared database connection. Use the deployed frontend URL for `BETTER_AUTH_URL` and `JWT_ISSUER`, and point the backend's `JWKS_URL` at the frontend's `/api/auth/jwks` endpoint. Serve the backend over HTTPS and allow the frontend origin in `CORS_ALLOWED_ORIGINS`.

For detailed setup, storage, and endpoint information, see the [frontend guide](frontend/README.md) and [API guide](backend/README.md).
