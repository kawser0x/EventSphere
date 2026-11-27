# EventSphere API

EventSphere serves the Bangladesh market. Prices are in BDT and event times are presented in `Asia/Dhaka`.

## Run locally

Use PHP 8.2 or newer and Composer 2. From the backend directory, copy `.env.example` to `.env`, then run the following.

```sh
composer install
composer serve
```

Open [the API health endpoint](http://127.0.0.1:8080/api/v1/health) to confirm that the server responds. Production web servers should use `public/` as the document root.

Set `CORS_ALLOWED_ORIGINS` to a comma-separated list of frontend origins, including their scheme and port where applicable.
