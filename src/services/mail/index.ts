export type MailPayload = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export interface MailProvider {
  send(payload: MailPayload): Promise<void>;
}
