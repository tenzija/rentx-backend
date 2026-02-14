import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/errors.js";
import { ZodError } from "zod";

export function errorMiddleware(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: "ValidationError", details: err.flatten() });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message, details: err.details ?? null });
  }

  console.error(err);
  return res.status(500).json({ error: "InternalServerError" });
}
