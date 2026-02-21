import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import * as C from "../controllers/auth.controller.js";

export const authRoutes = Router();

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
authRoutes.patch("/profile", validate(z.object({ body: z.object({
  email: z.string().email(),
  wallet_address: z.string().trim().min(1).nullable().optional(),
}) })), C.updateProfile);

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
