import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { makeMailProvider } from "../config/mail.js";
import { realChainXEcdPartnershipTemplate } from "../services/mail/templates.js";

const mailer = makeMailProvider();

export const sendEcdPartnershipEmail = asyncHandler(async (req: Request, res: Response) => {
  const email = String(req.body.email).trim().toLowerCase();
  const tpl = realChainXEcdPartnershipTemplate();

  await mailer.send({
    to: email,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  });

  res.status(200).json({ ok: true, email });
});
