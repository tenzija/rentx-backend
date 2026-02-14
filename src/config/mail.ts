import { loadEnv } from "./env.js";
import type { MailProvider } from "../services/mail/index.js";
import { makeResendProvider } from "../services/mail/resend.provider.js";
import { makeSendgridProvider } from "../services/mail/sendgrid.provider.js";

const env = loadEnv();

export function makeMailProvider(): MailProvider {
  if (env.MAIL_PROVIDER === "resend") {
    if (!env.RESEND_API_KEY || !env.RESEND_FROM) throw new Error("RESEND_API_KEY/RESEND_FROM required");
    return makeResendProvider(env.RESEND_API_KEY, env.RESEND_FROM);
  }

  if (!env.SENDGRID_API_KEY || !env.SENDGRID_FROM) throw new Error("SENDGRID_API_KEY/SENDGRID_FROM required");
  return makeSendgridProvider(env.SENDGRID_API_KEY, env.SENDGRID_FROM);
}
