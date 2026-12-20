import { cfg, log } from "./common";

export interface Mail { to: string; subject: string; text: string }
export interface Mailer { send(m: Mail): Promise<{ sent: boolean; reason?: string }> }

/** Records mails instead of sending. Used by tests and `npm run local`. */
export class MemoryMailer implements Mailer {
  outbox: Mail[] = [];
  async send(m: Mail) { this.outbox.push(m); return { sent: true }; }
}

class SesMailer implements Mailer {
  async send(m: Mail) {
    if (!cfg.fromEmail) {
      log("warn", "FROM_EMAIL is not set, e-mail skipped");
      return { sent: false, reason: "NO_SENDER" };
    }
    try {
      const { SESv2Client, SendEmailCommand } = await import("@aws-sdk/client-sesv2");
      const ses = new SESv2Client({ region: cfg.region });
      await ses.send(new SendEmailCommand({
        FromEmailAddress: cfg.fromEmail,
        Destination: { ToAddresses: [m.to] },
        Content: { Simple: {
          Subject: { Data: m.subject, Charset: "UTF-8" },
          Body: { Text: { Data: m.text, Charset: "UTF-8" } },
        } },
      }));
      return { sent: true };
    } catch (e) {
      // In the SES sandbox, unverified recipients are rejected. Don't leak the address.
      log("error", "SES send failed", { name: (e as Error).name });
      return { sent: false, reason: (e as Error).name };
    }
  }
}

let mailer: Mailer | undefined;
export const getMailer = (): Mailer => (mailer ??= new SesMailer());
export const setMailer = (m: Mailer) => { mailer = m; };
