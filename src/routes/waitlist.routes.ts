import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { waitlistJoinLimiter } from "../middleware/rateLimit.js";
import * as C from "../controllers/waitlist.controller.js";

export const waitlistRoutes = Router();

waitlistRoutes.post(
  "/join",
  validate(
    z.object({
      body: z.object({
        email: z.string().email(),
      }),
    })
  ),
  waitlistJoinLimiter,
  C.joinWaitlist
);
