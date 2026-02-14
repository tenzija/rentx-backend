import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import * as C from "../controllers/quotes.controller.js";

export const quotesRoutes = Router();

quotesRoutes.post(
  "/",
  validate(z.object({ body: z.object({
    payer: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
    recipient: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
    paymentToken: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
    items: z.array(z.object({
      serviceId: z.string().min(8),
      start: z.number().int().optional(),
      end: z.number().int().optional(),
      units: z.number().int().positive(),
      transferable: z.boolean().optional(),
    })).min(1),
  }) })),
  C.createQuote
);
