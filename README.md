# RentX Backend

Express + TypeScript API for RentX. It provides authentication, service listings, signed booking quotes (EIP-712), booking metadata, and basic quote/booking lifecycle updates.

## Stack

- Node.js `22.x`
- TypeScript (ESM)
- Express `5`
- MongoDB + Mongoose
- Ethers `v6`
- Zod validation
- Resend or SendGrid for transactional email

## Project Structure

- `src/` application source code
- `scripts/` local utility scripts
- `docker-compose.yml` local MongoDB service
- `.env.example` environment template

Additional module-level docs:

- [src/README.md](./src/README.md)
- [scripts/README.md](./scripts/README.md)

## Prerequisites

- Node.js `22.x`
- npm
- MongoDB (local or hosted)
- Access to EVM RPC + deployed contracts for quote signing and booking status updates

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Start MongoDB (Docker option):

```bash
docker compose up -d
```

3. Create env file:

```bash
cp .env.example .env
```

4. Fill required env vars in `.env`.

5. Run in development mode:

```bash
npm run dev
```

API will be available at `${API_URL}` from `.env` (default `http://localhost:4000`).

Health check:

```bash
GET /health
```

## Environment Variables

See `.env.example` for all values. Core variables:

### App and DB

- `NODE_ENV` = `development` | `test` | `production`
- `PORT`
- `API_URL`
- `APP_URL`
- `MONGO_URI`

### Auth

- `JWT_ACCESS_SECRET`
- `ACCESS_TOKEN_TTL_SECONDS`
- `REFRESH_TOKEN_TTL_DAYS`

### Mail

- `MAIL_PROVIDER` = `resend` | `sendgrid`
- Resend: `RESEND_API_KEY`, `RESEND_FROM`
- SendGrid: `SENDGRID_API_KEY`, `SENDGRID_FROM`

### Chain and Contracts

- `CHAIN_RPC_URL`
- `CHAIN_ID`
- `BOOKING_NFT_ADDRESS`
- `MARKETPLACE_ADDRESS`
- `QUOTE_SIGNER_PRIVATE_KEY`
- `MANAGER_PRIVATE_KEY` (optional; required for on-chain status updates)
- `METADATA_BASE_URL`

### Backblaze B2 (Service Images)

- `B2_S3_ENDPOINT` (for example `https://s3.us-east-005.backblazeb2.com`)
- `B2_BUCKET`
- `B2_KEY_ID`
- `B2_APPLICATION_KEY`
- `B2_PUBLIC_BASE_URL` (optional; only for public bucket/custom domain URL generation)
- `B2_REGION` (optional; inferred from endpoint when omitted)
- `B2_PRESIGN_TTL_SECONDS` (default `900`)

### Geocoding (Service Address -> Coordinates)

- `GEOCODING_BASE_URL` (default `https://nominatim.openstreetmap.org`)
- `GEOCODING_USER_AGENT` (default `rentx-backend/1.0`)
- `GEOCODING_TIMEOUT_MS` (default `6000`)

## Available Scripts

- `npm run dev` start API with `tsx watch`
- `npm run build` compile TS to `dist/`
- `npm start` run compiled build (`node dist/server.js`)

## API Base

All API routes are under:

- `/api`

Main route groups:

- `/api/auth`
- `/api/waitlist`
- `/api/services`
- `/api/quotes`
- `/api/refunds`
- `/api/metadata`

## Route Summary

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `PATCH /api/auth/me`
- `GET /api/auth/verify-email`
- `POST /api/auth/resend-verification`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

### Services

- `GET /api/services`
- `GET /api/services/:id`
- `POST /api/services/uploads/presign` (auth + role: `CLIENT` or `ADMIN`)
  - Content type: `application/json`
  - Body: `{ "contentType": "image/jpeg" | "image/png" | "image/webp" }`
  - Returns a short-lived `uploadUrl` for direct browser upload to Backblaze B2 and an object `key`
- `POST /api/services/images/view-urls` (public)
  - Content type: `application/json`
  - Body: `{ "imageKeys": ["services/....jpg"], "expiresInSeconds"?: 60..3600 }`
  - Returns fresh signed GET URLs for only the provided keys (for selective URL refresh in UI)
- `POST /api/services` (auth + role: `CLIENT` or `ADMIN`)
  - Content type: `application/json`
  - Address is required and geocoded server-side (no direct coordinate input needed):
    - `address.street`
    - `address.houseNumber`
    - Optional: `address.city`, `address.state`, `address.postalCode`, `address.country`
  - Send `imageKeys` (preferred) or `images` as array of uploaded object keys (max 8)
  - Service read endpoints return:
    - `address`: normalized/geocoded address object
    - `latitude` + `longitude`
    - `lat` + `lng` aliases
    - `coordinates`: `[longitude, latitude]`
    - `imageKeys`: stored object keys
    - `images`: signed URL array
    - `imageViews`: signed URL entries with `key`, `viewUrl`, `expiresInSeconds`, `expiresAt`

### Waitlist

- `POST /api/waitlist/join` (public, rate-limited: 1 request per hour per email)

### Quotes and Bookings

- `POST /api/quotes`
- `PATCH /api/quotes/offchain/:offchainRef` (auth + role: `CLIENT|ADMIN|CUSTOMER`)
- `GET /api/quotes/bookings/bought/:recipient`
- `GET /api/quotes/bookings/bought/provider/:provider`

### Metadata

- `GET /api/metadata/:tokenId`

### Refunds

- `POST /api/refunds/requests` (auth + role: `CUSTOMER`)
- `GET /api/refunds/requests/me` (auth + role: `CUSTOMER`)
- `GET /api/refunds/requests` (auth + role: `ADMIN`)
- `PATCH /api/refunds/requests/:id/decision` (auth + role: `ADMIN`)

## Auth Behavior

- Access token: JWT in `Authorization: Bearer <token>`
- Refresh token: rotated token, stored hashed in DB
- Refresh transport:
  - `HttpOnly` cookie `refresh_token` (path `/api/auth`)
  - or `Authorization: Bearer <refresh_token>`
  - or `x-refresh-token` header

Login requires verified email.

## Build and Run (Production)

```bash
npm run build
npm start
```

## Frontend Guide (Next.js 16.1.6)

Use this flow with private buckets:

1. Upload flow for creators:
   - Call `POST /api/services/uploads/presign` with `{ contentType }`.
   - Upload file via `PUT` to `uploadUrl` with provided headers.
   - Save returned `key`.
   - Create/update service with `imageKeys`.
2. Display flow for marketplace pages:
   - Call `GET /api/services` or `GET /api/services/:id`.
   - Render `images` immediately.
   - Keep `imageKeys` to refresh URLs later.
3. Selective refresh flow:
   - Before TTL expiry (or on `<img>` load failure), call:
     - `POST /api/services/images/view-urls` with the current `imageKeys`.
   - Replace only expired image URLs in component state.

Client refresh strategy:

- Use `expiresAt` from `imageViews` (or response from `/images/view-urls`) to schedule refresh ~60s before expiry.
- If any image fails to load with `403/401`, trigger one immediate refresh call for that key.
- Keep the refresh endpoint call batched by service/list page to reduce request count.

Example response shape from `/api/services/images/view-urls`:

```json
{
  "items": [
    {
      "key": "services/1700000000000-uuid.jpg",
      "viewUrl": "https://s3.us-east-005.backblazeb2.com/...",
      "expiresInSeconds": 900,
      "expiresAt": "2026-03-03T11:15:00.000Z",
      "method": "GET"
    }
  ]
}
```

## Notes

- Current repository state may include local uncommitted changes (for example `src/server.ts`), which are not modified by documentation updates.
- This backend expects contract-level compatibility with the EIP-712 quote format used in `src/services/quotes/eip712.ts`.
