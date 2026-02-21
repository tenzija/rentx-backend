import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as C from "../controllers/quotes.controller.js";

export const quotesRoutes = Router();

const ADDRESS = /^0x[a-fA-F0-9]{40}$/;
const OBJECT_ID = /^[a-fA-F0-9]{24}$/;

const U32_MAX = 4_294_967_295;
const U64_MAX_SAFE = Number.MAX_SAFE_INTEGER; // cannot safely validate beyond this with JS numbers

quotesRoutes.post(
  "/",
  validate(
    z.object({
      body: z.object({
        payer: z.string().regex(ADDRESS),
        recipient: z.string().regex(ADDRESS),
        paymentToken: z.string().regex(ADDRESS),
        items: z
          .array(
            z.object({
              serviceId: z.string().regex(OBJECT_ID),
              start: z.number().int().nonnegative().max(U64_MAX_SAFE).optional(),
              end: z.number().int().nonnegative().max(U64_MAX_SAFE).optional(),
              units: z.number().int().positive().max(U32_MAX),
              transferable: z.boolean().optional(),
            })
          )
          .min(1),
      }),
    })
  ),
  C.createQuote
);

quotesRoutes.patch(
  "/offchain/:offchainRef",
  requireAuth,
  requireRole("CLIENT", "ADMIN", "CUSTOMER"),
  validate(
    z.object({
      params: z.object({
        offchainRef: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
      }),
      body: z
        .object({
          tokenId: z.number().int().positive().optional(),
          status: z.string().min(1).optional(),
        })
        .refine(body => body.tokenId !== undefined || body.status !== undefined, {
          message: "Provide at least one field to update",
        }),
    })
  ),
  C.updateQuoteAndBookingByOffchainRef
);

quotesRoutes.get(
  "/bookings/bought/:recipient",
  validate(
    z.object({
      params: z.object({
        recipient: z.string().regex(ADDRESS),
      }),
    })
  ),
  C.getBoughtBookingsByRecipient
);

quotesRoutes.get(
  "/bookings/bought/provider/:provider",
  validate(
    z.object({
      params: z.object({
        provider: z.string().regex(ADDRESS),
      }),
    })
  ),
  C.getBoughtBookingsByProvider
);
