import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import * as C from "../controllers/auth.controller.js";

export const authRoutes = Router();

const updateMeBodySchema = z
  .object({
    wallet_address: z.string().regex(/^0x[a-fA-F0-9]{40}$/).nullable().optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z.string().min(8).optional(),
  })
  .superRefine((body, ctx) => {
    const wantsWalletUpdate = body.wallet_address !== undefined;
    const wantsPasswordUpdate = body.currentPassword !== undefined || body.newPassword !== undefined;

    if (!wantsWalletUpdate && !wantsPasswordUpdate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide at least one field to update",
      });
    }

    if (body.currentPassword === undefined && body.newPassword !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currentPassword"],
        message: "currentPassword is required when setting newPassword",
      });
    }

    if (body.currentPassword !== undefined && body.newPassword === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["newPassword"],
        message: "newPassword is required when setting currentPassword",
      });
    }

    if (
      body.currentPassword !== undefined &&
      body.newPassword !== undefined &&
      body.currentPassword === body.newPassword
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["newPassword"],
        message: "newPassword must be different from currentPassword",
      });
    }
  });

authRoutes.post("/register", validate(z.object({ body: z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["CLIENT", "CUSTOMER"]).optional(),
}) })), C.register);

authRoutes.post("/login", validate(z.object({ body: z.object({
  email: z.string().email(),
  password: z.string().min(1),
}) })), C.login);

authRoutes.post("/refresh", C.refresh);
authRoutes.post("/logout", C.logout);
authRoutes.get("/me", C.me);
authRoutes.patch(
  "/me",
  requireAuth,
  validate(
    z.object({
      body: updateMeBodySchema,
    })
  ),
  C.updateMe
);

authRoutes.get("/verify-email", C.verifyEmail);

authRoutes.post("/resend-verification", validate(z.object({ body: z.object({
  email: z.string().email(),
}) })), C.resendVerification);

authRoutes.post("/forgot-password", validate(z.object({ body: z.object({
  email: z.string().email(),
}) })), C.forgotPassword);

authRoutes.post("/reset-password", validate(z.object({ body: z.object({
  email: z.string().email(),
  token: z.string().min(10),
  newPassword: z.string().min(8),
}) })), C.resetPassword);
