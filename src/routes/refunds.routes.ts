import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as C from "../controllers/refunds.controller.js";

export const refundsRoutes = Router();

const OBJECT_ID = /^[a-fA-F0-9]{24}$/;
const OFFCHAIN_REF = /^0x[a-fA-F0-9]{64}$/;

refundsRoutes.post(
  "/requests",
  requireAuth,
  requireRole("CUSTOMER"),
  validate(
    z.object({
      body: z.object({
        offchainRef: z.string().regex(OFFCHAIN_REF),
        reason: z.string().trim().min(5).max(1_000).optional(),
      }),
    })
  ),
  C.createRefundRequest
);

refundsRoutes.get("/requests/me", requireAuth, requireRole("CUSTOMER"), C.getMyRefundRequests);

refundsRoutes.get(
  "/requests",
  requireAuth,
  requireRole("ADMIN"),
  validate(
    z.object({
      query: z.object({
        status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
        offchainRef: z.string().regex(OFFCHAIN_REF).optional(),
        limit: z.coerce.number().int().positive().max(100).optional(),
      }),
    })
  ),
  C.listRefundRequests
);

refundsRoutes.patch(
  "/requests/:id/decision",
  requireAuth,
  requireRole("ADMIN"),
  validate(
    z.object({
      params: z.object({
        id: z.string().regex(OBJECT_ID),
      }),
      body: z
        .object({
          decision: z.enum(["APPROVED", "REJECTED"]),
          decisionNote: z.string().trim().min(5).max(1_000).optional(),
        })
        .refine(body => body.decision === "APPROVED" || Boolean(body.decisionNote), {
          message: "decisionNote is required when decision is REJECTED",
          path: ["decisionNote"],
        }),
    })
  ),
  C.decideRefundRequest
);
