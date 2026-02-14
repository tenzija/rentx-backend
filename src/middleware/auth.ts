import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/errors.js";
import { loadEnv } from "../config/env.js";
import { verifyAccessToken } from "../services/tokens.service.js";

const env = loadEnv();

export type AuthUser = { userId: string; role: string; emailVerified: boolean };

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthUser;
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) throw new ApiError(401, "Missing access token");

  const decoded = verifyAccessToken(token, env.JWT_ACCESS_SECRET);
  req.auth = { userId: decoded.sub, role: decoded.role, emailVerified: decoded.emailVerified };
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) throw new ApiError(401, "Unauthorized");
    if (!roles.includes(req.auth.role)) throw new ApiError(403, "Forbidden");
    next();
  };
}
