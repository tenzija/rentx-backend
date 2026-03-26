# `src/` Overview

This directory contains the Express API implementation.

## High-Level Architecture

- `server.ts` bootstraps env, DNS behavior, Mongo connection, and HTTP listener.
- `app.ts` configures Express middleware and mounts routes.
- `routes/` declares endpoint paths + validation wiring.
- `controllers/` maps HTTP requests to business services.
- `services/` contains domain logic (auth, mail, quotes/signing).
- `models/` contains Mongoose schemas.
- `middleware/` shared auth, validation, and error middleware.
- `config/` typed env loading and shared adapters (mail, chain, mongo).
- `utils/` lightweight helpers.

## Request Flow

1. Route-level Zod validation (`middleware/validate.ts`).
2. Optional auth/role middleware (`middleware/auth.ts`).
3. Controller delegates to service functions.
4. Service reads/writes Mongo and/or chain integration.
5. Errors are normalized in `middleware/error.ts`.

## Core Modules

### Authentication (`services/auth.service.ts`)

- Registration with hashed password (`bcryptjs`)
- Email verification workflow
- Login with JWT access token + rotating refresh token
- Password reset via email token
- Profile update (`wallet_address` + authenticated password change)

### Quotes (`services/quotes/quotes.service.ts`)

- Validates quote request addresses/items
- Loads service pricing from Mongo
- Builds booking rows and quote line items
- Signs EIP-712 quote using `QUOTE_SIGNER_PRIVATE_KEY`
- Returns digest/signature/itemsHash for on-chain usage
- Supports offchainRef-based updates for `tokenId`/`status`
- On status update, optionally calls `bookingNFT.setStatus(...)` using `MANAGER_PRIVATE_KEY`

### Refunds (`services/refunds.service.ts`)

- Allows `CUSTOMER` users to request refunds for their own bookings
- Prevents duplicate pending refund requests for the same booking
- Allows `ADMIN` users to approve/reject requests with decision notes
- Marks booking as `REFUNDED` when request is approved

### Metadata (`controllers/metadata.controller.ts`)

- Exposes NFT metadata JSON by `tokenId`
- Reads booking record and maps fields into NFT metadata shape

## Data Models

- `User`: account, role, verification and reset token state
- `RefreshToken`: hashed rotating refresh sessions
- `Service`: publishable service listing + token-denominated pricing + geocoded address coordinates
- `Booking`: off-chain booking record per line item
- `Quote`: signed quote envelope + line items + usage fields

## Security and Validation Conventions

- Input validation with Zod on route boundaries
- Access token required for protected endpoints
- Role checks for privileged operations
- Refresh tokens stored hashed (never raw)
- Consistent API errors via `ApiError`

## Base Paths

- Health: `/health`
- API: `/api/*`

Route registration lives in `routes/index.ts`.
