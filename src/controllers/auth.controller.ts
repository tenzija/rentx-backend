import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as Auth from "../services/auth.service.js";
import { ApiError } from "../utils/errors.js";

function setRefreshCookie(res: Response, token: string) {
  res.cookie("refresh_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const user = await Auth.register(req.body);
  res.status(201).json({ id: user._id, email: user.email });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, accessToken, refreshToken, refreshExpiresAt } = await Auth.login({
    email: req.body.email,
    password: req.body.password,
    userAgent: req.headers["user-agent"],
    ip: req.ip,
  });

  setRefreshCookie(res, refreshToken);

  res.json({
    accessToken,
    refreshExpiresAt,
    user: { id: user._id, email: user.email, role: user.role, emailVerified: user.emailVerified },
  });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refresh_token;
  if (!refreshToken) throw new ApiError(401, "Missing refresh token");

  const { user, accessToken, refreshToken: newRefresh } = await Auth.refresh(
    refreshToken,
    req.headers["user-agent"],
    req.ip
  );

  setRefreshCookie(res, newRefresh);

  res.json({ accessToken, user: { id: user._id, email: user.email, role: user.role, emailVerified: user.emailVerified } });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refresh_token;
  if (refreshToken) await Auth.logout(refreshToken);
  res.clearCookie("refresh_token", { path: "/api/auth" });
  res.status(204).send();
});

export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const email = String(req.query.email ?? "");
  const token = String(req.query.token ?? "");
  await Auth.verifyEmail(email, token);
  res.json({ ok: true });
});

export const resendVerification = asyncHandler(async (req: Request, res: Response) => {
  await Auth.sendEmailVerification(req.body.email);
  res.json({ ok: true });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  await Auth.forgotPassword(req.body.email);
  res.json({ ok: true });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await Auth.resetPassword(req.body.email, req.body.token, req.body.newPassword);
  res.json({ ok: true });
});
