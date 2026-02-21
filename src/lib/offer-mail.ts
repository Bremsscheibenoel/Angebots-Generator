import nodemailer from "nodemailer";

import type { OfferData } from "@/lib/offer-schema";

type SendOfferMailInput = {
  offer: OfferData;
  recipientEmail: string;
  emailSubject?: string;
  pdfBuffer: Buffer;
};

type SendOfferMailResult =
  | { sent: true; delivery: "smtp" | "dev-test-account"; previewUrl?: string }
  | { sent: false; reason: string };

type MailerConfig = {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  delivery: "smtp" | "dev-test-account";
};

let testAccountPromise: Promise<nodemailer.TestAccount> | null = null;

function getConfiguredMailerConfig(): MailerConfig | null {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM;

  if (!host || !port || !user || !pass || !from) {
    return null;
  }

  return {
    host,
    port: Number(port),
    user,
    pass,
    from,
    delivery: "smtp"
  };
}

async function getDevTestMailerConfig(): Promise<MailerConfig | null> {
  if (process.env.NODE_ENV === "production") {
    return null;
  }

  try {
    if (!testAccountPromise) {
      testAccountPromise = nodemailer.createTestAccount();
    }

    const account = await testAccountPromise;

    return {
      host: "smtp.ethereal.email",
      port: 587,
      user: account.user,
      pass: account.pass,
      from: `Angebots-Generator <${account.user}>`,
      delivery: "dev-test-account"
    };
  } catch {
    return null;
  }
}

export async function sendOfferMail({
  offer,
  recipientEmail,
  emailSubject,
  pdfBuffer
}: SendOfferMailInput): Promise<SendOfferMailResult> {
  const config = getConfiguredMailerConfig() ?? (await getDevTestMailerConfig());

  if (!config) {
    return {
      sent: false,
      reason: "Mailversand ist nicht verfügbar. SMTP konfigurieren oder im Dev-Modus Netzwerk prüfen."
    };
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.user,
      pass: config.pass
    }
  });

  const subject = emailSubject?.trim() || `Ihr Angebot ${offer.offerNumber}`;

  const info = await transporter.sendMail({
    from: config.from,
    to: recipientEmail,
    subject,
    text: [
      `Guten Tag ${offer.customer.name},`,
      "",
      `anbei erhalten Sie Ihr Angebot ${offer.offerNumber}.`,
      `Gesamtsumme: ${offer.total.toFixed(2)} €`,
      "",
      "Viele Grüße"
    ].join("\n"),
    attachments: [
      {
        filename: `${offer.offerNumber}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf"
      }
    ]
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);

  return {
    sent: true,
    delivery: config.delivery,
    previewUrl: previewUrl || undefined
  };
}
