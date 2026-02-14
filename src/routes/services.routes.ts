import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as C from "../controllers/services.controller.js";

export const servicesRoutes = Router();

servicesRoutes.get("/", C.listServices);
servicesRoutes.get("/:id", C.getService);

servicesRoutes.post(
  "/",
  requireAuth,
  requireRole("CLIENT", "ADMIN"),
  validate(z.object({ body: z.object({
    serviceType: z.number().int().min(0).max(4),
    title: z.string().min(3),
    description: z.string().min(10),
    providerAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
    pricing: z.array(z.object({
      paymentToken: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
      amountPerUnit: z.string().regex(/^\d+$/),
    })).min(1),
    published: z.boolean().optional(),
  }) })),
  C.createService
);
