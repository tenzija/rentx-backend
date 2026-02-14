import jwt from "jsonwebtoken";
import type { UserDoc } from "../models/User.js";

export function signAccessToken(params: { user: UserDoc; secret: string; ttlSeconds: number }) {
  const { user, secret, ttlSeconds } = params;
  return jwt.sign(
    { role: user.role, emailVerified: user.emailVerified },
    secret,
    { subject: user._id.toString(), expiresIn: ttlSeconds }
  );
}

export function verifyAccessToken(token: string, secret: string) {
  return jwt.verify(token, secret) as { sub: string; role: string; emailVerified: boolean; iat: number; exp: number };
}
