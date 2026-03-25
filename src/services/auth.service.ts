import bcrypt from "bcryptjs";
import { UserModel } from "../models/User.js";
import { RefreshTokenModel } from "../models/RefreshToken.js";
import { ApiError } from "../utils/errors.js";
import { randomToken, sha256 } from "../utils/crypto.js";
import { signAccessToken } from "./tokens.service.js";
import { makeMailProvider } from "../config/mail.js";
import { loadEnv } from "../config/env.js";
import { verifyEmailTemplate, resetPasswordTemplate } from "./mail/templates.js";

const env = loadEnv();
const mailer = makeMailProvider();

export async function register(params: { email: string; password: string; role?: "CLIENT" | "CUSTOMER" }) {
  const email = params.email.toLowerCase().trim();

  const existing = await UserModel.findOne({ email });
  if (existing) throw new ApiError(409, "Email already registered");

  const passwordHash = await bcrypt.hash(params.password, 12);

  const user = await UserModel.create({
    email,
    passwordHash,
    role: params.role ?? "CUSTOMER",
    emailVerified: false,
  });

  await sendEmailVerification(user.email);

  return user;
}

export async function login(params: { email: string; password: string; userAgent?: string; ip?: string }) {
  const email = params.email.toLowerCase().trim();

  const user = await UserModel.findOne({ email });
  if (!user) throw new ApiError(401, "Invalid credentials");

  const ok = await bcrypt.compare(params.password, user.passwordHash);
  if (!ok) throw new ApiError(401, "Invalid credentials");

  // You can require verified email for CLIENT role if you want:
  if (!user.emailVerified) throw new ApiError(403, "Email not verified");

  const accessToken = signAccessToken({ user, secret: env.JWT_ACCESS_SECRET, ttlSeconds: env.ACCESS_TOKEN_TTL_SECONDS });

  // Refresh token = random, stored hashed in DB
  const refreshRaw = randomToken(48);
  const refreshHash = sha256(refreshRaw);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash: refreshHash,
    expiresAt,
    userAgent: params.userAgent ?? null,
    ip: params.ip ?? null,
  });

  return { user, accessToken, refreshToken: refreshRaw, refreshExpiresAt: expiresAt };
}

export async function refresh(refreshTokenRaw: string, userAgent?: string, ip?: string) {
  const tokenHash = sha256(refreshTokenRaw);

  const existing = await RefreshTokenModel.findOne({ tokenHash, revokedAt: null });
  if (!existing) throw new ApiError(401, "Invalid refresh token");

  if (existing.expiresAt.getTime() < Date.now()) throw new ApiError(401, "Refresh token expired");

  // rotate refresh token
  existing.revokedAt = new Date();
  await existing.save();

  const user = await UserModel.findById(existing.userId);
  if (!user) throw new ApiError(401, "Invalid refresh token");

  const accessToken = signAccessToken({ user, secret: env.JWT_ACCESS_SECRET, ttlSeconds: env.ACCESS_TOKEN_TTL_SECONDS });

  const refreshRaw = randomToken(48);
  const refreshHash = sha256(refreshRaw);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash: refreshHash,
    expiresAt,
    userAgent: userAgent ?? null,
    ip: ip ?? null,
  });

  return { user, accessToken, refreshToken: refreshRaw, refreshExpiresAt: expiresAt };
}

export async function getUserFromRefreshToken(refreshTokenRaw: string) {
  const tokenHash = sha256(refreshTokenRaw);

  const existing = await RefreshTokenModel.findOne({ tokenHash, revokedAt: null });
  if (!existing) throw new ApiError(401, "Invalid refresh token");
  if (existing.expiresAt.getTime() < Date.now()) throw new ApiError(401, "Refresh token expired");

  const user = await UserModel.findById(existing.userId);
  if (!user) throw new ApiError(401, "Invalid refresh token");

  return user;
}

export async function updateProfileByUserId(params: {
  userId: string;
  wallet_address?: string | null;
  currentPassword?: string;
  newPassword?: string;
}) {
  const user = await UserModel.findById(params.userId);
  if (!user) throw new ApiError(404, "User not found");

  const wantsPasswordUpdate = params.currentPassword !== undefined || params.newPassword !== undefined;
  let passwordChanged = false;

  if (wantsPasswordUpdate) {
    if (!params.currentPassword || !params.newPassword) {
      throw new ApiError(400, "currentPassword and newPassword are required together");
    }

    const currentPasswordMatches = await bcrypt.compare(params.currentPassword, user.passwordHash);
    if (!currentPasswordMatches) throw new ApiError(400, "Current password is incorrect");

    const newPasswordMatchesCurrent = await bcrypt.compare(params.newPassword, user.passwordHash);
    if (newPasswordMatchesCurrent) {
      throw new ApiError(400, "New password must be different from current password");
    }

    user.passwordHash = await bcrypt.hash(params.newPassword, 12);
    passwordChanged = true;
  }

  if (params.wallet_address !== undefined) {
    user.wallet_address = params.wallet_address?.trim() || null;
  }

  await user.save();

  if (passwordChanged) {
    await RefreshTokenModel.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }

  return user;
}

export async function logout(refreshTokenRaw: string) {
  const tokenHash = sha256(refreshTokenRaw);
  await RefreshTokenModel.updateOne({ tokenHash, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

export async function sendEmailVerification(email: string) {
  const user = await UserModel.findOne({ email: email.toLowerCase().trim() });
  if (!user) return;

  if (user.emailVerified) return;

  const raw = randomToken(32);
  const hash = sha256(raw);

  user.emailVerifyTokenHash = hash;
  user.emailVerifyExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  const link = `${env.API_URL}/api/auth/verify-email?token=${raw}&email=${encodeURIComponent(user.email)}`;
  const tpl = verifyEmailTemplate(link);

  await mailer.send({
    to: user.email,
    subject: tpl.subject,
    html: tpl.html,
  });
}

export async function verifyEmail(email: string, token: string) {
  const user = await UserModel.findOne({ email: email.toLowerCase().trim() });
  if (!user) throw new ApiError(400, "Invalid token");

  if (!user.emailVerifyTokenHash || !user.emailVerifyExpiresAt) throw new ApiError(400, "Invalid token");
  if (user.emailVerifyExpiresAt.getTime() < Date.now()) throw new ApiError(400, "Token expired");

  if (user.emailVerifyTokenHash !== sha256(token)) throw new ApiError(400, "Invalid token");

  user.emailVerified = true;
  user.emailVerifyTokenHash = null;
  user.emailVerifyExpiresAt = null;
  await user.save();
}

export async function forgotPassword(email: string) {
  const user = await UserModel.findOne({ email: email.toLowerCase().trim() });
  if (!user) return; // don't leak existence

  const raw = randomToken(32);
  const hash = sha256(raw);

  user.passwordResetTokenHash = hash;
  user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const link = `${env.APP_URL}/auth/reset-password?token=${raw}&email=${encodeURIComponent(user.email)}`;
  const tpl = resetPasswordTemplate(link);

  await mailer.send({
    to: user.email,
    subject: tpl.subject,
    html: tpl.html,
  });
}

export async function resetPassword(email: string, token: string, newPassword: string) {
  const user = await UserModel.findOne({ email: email.toLowerCase().trim() });
  if (!user) throw new ApiError(400, "Invalid token");

  if (!user.passwordResetTokenHash || !user.passwordResetExpiresAt) throw new ApiError(400, "Invalid token");
  if (user.passwordResetExpiresAt.getTime() < Date.now()) throw new ApiError(400, "Token expired");
  if (user.passwordResetTokenHash !== sha256(token)) throw new ApiError(400, "Invalid token");

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  await user.save();

  // revoke all refresh tokens for that user (optional but recommended)
  await RefreshTokenModel.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
}
