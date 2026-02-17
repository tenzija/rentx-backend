//// src\services\mail\resend.provider.ts
import { Resend } from "resend";
import type { MailProvider, MailPayload } from "./index.js";

function normalizeFrom(from: string) {
  // Handles accidental quotes in .env like: "RentX <...>"
  const trimmed = from.trim();
  return trimmed.replace(/^"(.*)"$/, "$1");
}

export function makeResendProvider(apiKey: string, from: string): MailProvider {
  if (!apiKey?.trim()) throw new Error("RESEND_API_KEY is missing/empty");
  if (!from?.trim()) throw new Error("RESEND_FROM is missing/empty");

  const resend = new Resend(apiKey);
  const fromNorm = normalizeFrom(from);

  return {
    async send(payload: MailPayload) {
      // const to = payload.to?.trim();
      // if (!to) throw new Error("MailPayload.to is required");
      const to = 'realchainx@gmail.com' // for testing purposes

      const { data, error } = await resend.emails.send({
        from: fromNorm,
        to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });

      // IMPORTANT: Resend can return { error } without throwing.
      if (error) {
        throw new Error(
          `[mail][resend] send failed: ${error.message} (from=${fromNorm} to=${to} subject="${payload.subject}")`
        );
      }

      // Helpful when debugging dev env
      console.log(
        `[mail][resend] sent id=${data?.id ?? "n/a"} from=${fromNorm} to=${to} subject="${payload.subject}"`
      );
    },
  };
}
