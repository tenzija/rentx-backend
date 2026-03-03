# `scripts/` Overview

This folder contains helper scripts for local validation and debugging.

## `verify-quote.mjs`

Purpose:

- Calls `POST /api/quotes` to get a signed quote
- Recomputes `itemsHash` and EIP-712 digest locally
- Recovers signer from returned signature
- Compares recovered signer to on-chain `quoteSigner()`

This is useful to confirm backend signing output is chain-compatible.

## Prerequisites

- Backend API running
- RPC endpoint reachable
- Correct contract addresses in env
- Seed data/service ID that exists in Mongo

## Required Environment

- `API_URL`
- `CHAIN_RPC_URL`
- `CHAIN_ID`
- `MARKETPLACE_ADDRESS`

The current script includes hardcoded sample values (`payer`, `paymentToken`, `serviceId`, etc.). Update those before running.

## Run

```bash
node scripts/verify-quote.mjs
```

## Expected Output

Key checks printed by the script:

- `Digest matches backend: true`
- `Signer matches on-chain: true`

If either is `false`, verify:

- API env (`CHAIN_ID`, `MARKETPLACE_ADDRESS`, `QUOTE_SIGNER_PRIVATE_KEY`)
- Script inputs (`serviceId`, token addresses, participants)
- On-chain `quoteSigner` configuration

## `smoke-service-image-upload.mjs`

Purpose:

- Calls `POST /api/services/uploads/presign`
- Uploads an image to Backblaze B2 via presigned `PUT`
- Creates a service using returned `imageKeys`
- Calls `POST /api/services/images/view-urls` to verify refresh flow
- Optionally deletes the created service

Required Environment:

- `API_URL`
- `JWT_ACCESS_SECRET`
- B2 env values used by backend (`B2_*`)

Optional Environment:

- `SMOKE_IMAGE_PATH` (defaults to embedded 1x1 png)
- `SMOKE_USER_ID` (defaults to `64b000000000000000000001`)
- `SMOKE_PROVIDER_ADDRESS` (defaults to `BOOKING_NFT_ADDRESS` or `MARKETPLACE_ADDRESS`)
- `SMOKE_CLEANUP_SERVICE=false` to keep created service record

Run:

```bash
npm run smoke:service-image-upload
```
