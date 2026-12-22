import nodemailer from "nodemailer";
export const sendAuthEmail = async (to: string, subject: string, url: string) => {
    const production = process.env.NODE_ENV === "production";
    const from = process.env.AUTH_EMAIL_FROM;
    if (!from) throw new Error("AUTH_EMAIL_FROM must be configured for authentication email");
    if (process.env.RESEND_API_KEY) {
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ from, to: [to], subject, text: `${subject}\n\n${url}\n\nIf you did not request this, you can ignore this email.` }),
      });
      if (!result.ok) throw new Error("Authentication email delivery failed");
      return;
    }
    if (!process.env.SMTP_HOST) throw new Error("Configure SMTP_HOST or RESEND_API_KEY for authentication email");
    await nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_PORT === "465",
      requireTLS: production,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    }).sendMail({ from, to, subject, text: `${subject}\n\n${url}` });
  };
