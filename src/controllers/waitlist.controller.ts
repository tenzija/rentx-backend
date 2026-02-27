import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { WaitlistModel } from "../models/Waitlist.js";

export const joinWaitlist = asyncHandler(async (req: Request, res: Response) => {
  const email = String(req.body.email).trim().toLowerCase();

  const existing = await WaitlistModel.findOne({ email }).lean();
  if (existing) {
    return res.status(200).json({ ok: true, alreadyJoined: true });
  }

  await WaitlistModel.create({ email });
  return res.status(201).json({ ok: true, alreadyJoined: false });
});
