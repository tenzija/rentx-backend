import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { WaitlistModel } from "../models/Waitlist.js";
import { makeMailProvider } from "../config/mail.js";
import { waitlistJoinedTemplate } from "../services/mail/templates.js";

const mailer = makeMailProvider();

export const joinWaitlist = asyncHandler(async (req: Request, res: Response) => {
  const email = String(req.body.email).trim().toLowerCase();

  const existing = await WaitlistModel.findOne({ email }).lean();
  if (existing) {
    return res.status(200).json({ ok: true, alreadyJoined: true });
  }

  await WaitlistModel.create({ email });

  const tpl = waitlistJoinedTemplate();
  try {
    await mailer.send({
      to: email,
      subject: tpl.subject,
      html: tpl.html,
      text: tpl.text,
    });
  } catch (error) {
    console.error(`[waitlist] failed to send confirmation email to ${email}`, error);
  }

  return res.status(201).json({ ok: true, alreadyJoined: false });
});
