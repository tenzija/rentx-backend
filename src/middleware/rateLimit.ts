import rateLimit from "express-rate-limit";
import type { Request } from "express";

function getWaitlistKey(req: Request): string {
  const email = req.body?.email;
  if (typeof email === "string" && email.trim().length > 0) {
    return `waitlist:${email.trim().toLowerCase()}`;
  }

  return `waitlist:ip:${req.ip}`;
}

export const waitlistJoinLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 1,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: getWaitlistKey,
  message: {
    error: "TooManyRequests",
    details: "You can join the waitlist once every hour.",
  },
});
