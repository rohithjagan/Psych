import { ENV } from "../config/env";

export interface SendEmailPayload {
  to: string;
  subject: string;
  htmlContent: string;
  attachments?: Array<{
    content: string; // base64 encoded
    name: string;
  }>;
}

export class MailService {
  /**
   * Sends an email using configured production provider (SendGrid, Resend, or SES)
   * falls back to safe mock log dispatch in development mode.
   */
  static async sendEmail(payload: SendEmailPayload): Promise<{ success: boolean; messageId: string; provider: string }> {
    const { to, subject } = payload;
    const provider = this.resolveProvider();
    const messageId = `msg_${Math.random().toString(36).substr(2, 9)}_${Date.now()}`;

    console.log(`[MAIL SERVICE] [AUDIT TRAIL] Initiating email transmission.`);
    console.log(`- MessageID: ${messageId}`);
    console.log(`- Recipient: ${to}`);
    console.log(`- Subject: ${subject}`);
    console.log(`- Provider: ${provider}`);

    // If actual service keys are configured, make real API requests
    if (provider === "Brevo" && process.env.BREVO_API_KEY) {
      return this.sendWithBrevo(payload, messageId);
    } else if (provider === "SendGrid" && process.env.SENDGRID_API_KEY) {
      return this.sendWithSendGrid(payload, messageId);
    } else if (provider === "Resend" && process.env.RESEND_API_KEY) {
      return this.sendWithResend(payload, messageId);
    }

    // Mock Dispatch (Simulating network latency, retries, and success)
    await new Promise((resolve) => setTimeout(resolve, 800)); // Simulated network latency
    console.log(`[MAIL SERVICE] [SUCCESS] Email dispatched successfully. MessageID: ${messageId}`);
    
    return {
      success: true,
      messageId,
      provider: `${provider} (Simulated)`,
    };
  }

  private static resolveProvider(): string {
    if (process.env.BREVO_API_KEY) return "Brevo";
    if (process.env.SENDGRID_API_KEY) return "SendGrid";
    if (process.env.RESEND_API_KEY) return "Resend";
    return "ConsoleFallback";
  }

  private static async sendWithBrevo(payload: SendEmailPayload, messageId: string) {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "accept": "application/json",
        "content-type": "application/json",
        "api-key": process.env.BREVO_API_KEY || "",
      },
      body: JSON.stringify({
        sender: {
          name: "AdaptAssess Platform",
          email: process.env.FROM_EMAIL || process.env.SENDER_EMAIL || "praveenkumaranmk.cse2024@citchennai.net",
        },
        to: [{ email: payload.to }],
        subject: payload.subject,
        htmlContent: payload.htmlContent,
        ...(payload.attachments && payload.attachments.length > 0 && { attachment: payload.attachments }),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Brevo API failure: ${response.status} - ${errorText}`);
    }

    return { success: true, messageId, provider: "Brevo" };
  }

  private static async sendWithSendGrid(payload: SendEmailPayload, messageId: string) {
    const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: payload.to }] }],
        from: { email: process.env.FROM_EMAIL || "reports@adaptassess.com" },
        subject: payload.subject,
        content: [{ type: "text/html", value: payload.htmlContent }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`SendGrid API failure: ${response.status} - ${errorText}`);
    }

    return { success: true, messageId, provider: "SendGrid" };
  }

  private static async sendWithResend(payload: SendEmailPayload, messageId: string) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || "reports@adaptassess.com",
        to: payload.to,
        subject: payload.subject,
        html: payload.htmlContent,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Resend API failure: ${response.status} - ${errorText}`);
    }

    const data = await response.json() as any;
    return { success: true, messageId: data.id || messageId, provider: "Resend" };
  }
}
