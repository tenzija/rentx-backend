import { Resend } from "resend";
import type { MailProvider, MailPayload } from "./index.js";

export function makeResendProvider(apiKey: string, from: string): MailProvider {
  const resend = new Resend(apiKey);

  return {
    async send(payload: MailPayload) {
      await resend.emails.send({
        from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });
    },
  };
}
