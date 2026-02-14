import sgMail from "@sendgrid/mail";
import type { MailProvider, MailPayload } from "./index.js";

export function makeSendgridProvider(apiKey: string, from: string): MailProvider {
  sgMail.setApiKey(apiKey);

  return {
    async send(payload: MailPayload) {
      await sgMail.send({
        from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });
    },
  };
}
