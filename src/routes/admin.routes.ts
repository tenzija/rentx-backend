import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as C from "../controllers/admin.controller.js";

export const adminRoutes = Router();

adminRoutes.post(
  "/emails/partnership",
  requireAuth,
  requireRole("ADMIN"),
  validate(
    z.object({
      body: z.object({
        email: z.string().email(),
      }),
    })
  ),
  C.sendEcdPartnershipEmail
);
