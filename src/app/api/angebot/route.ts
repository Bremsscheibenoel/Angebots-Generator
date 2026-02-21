import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";

import { sendOfferMail } from "@/lib/offer-mail";
import { buildOfferPdfBuffer } from "@/lib/offer-pdf";
import {
  createOfferRequestSchema,
  type CreateOfferRequest,
  type OfferData
} from "@/lib/offer-schema";
import { getOffer, saveOffer } from "@/lib/offer-store";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";

function getOfferValidityDays(): number {
  const raw = process.env.OFFER_VALID_DAYS;
  const parsed = Number(raw);

  if (!raw || Number.isNaN(parsed) || parsed <= 0) {
    return 14;
  }

  return Math.floor(parsed);
}

function createOfferNumber(): string {
  return `AG-${new Date().getFullYear()}-${randomUUID().toUpperCase()}`;
}

function buildOfferPayload(body: CreateOfferRequest): OfferData {
  const normalizedItems = body.items.map((item) => ({
    description: item.description.trim(),
    quantity: Number(item.quantity),
    unitPrice: Number(item.unitPrice),
    lineTotal: Number((item.quantity * item.unitPrice).toFixed(2))
  }));

  const subtotal = Number(
    normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  );
  const vatAmount = Number((subtotal * body.vatRate).toFixed(2));
  const total = Number((subtotal + vatAmount).toFixed(2));

  const now = new Date();
  const validUntil = new Date(now);
  validUntil.setDate(validUntil.getDate() + getOfferValidityDays());

  const offerNumber = createOfferNumber();

  return {
    offerNumber,
    createdAt: now.toISOString(),
    validUntil: validUntil.toISOString(),
    customer: {
      name: body.customerName,
      email: body.customerEmail,
      address: body.customerAddress
    },
    items: normalizedItems,
    subtotal,
    vatRate: body.vatRate,
    vatAmount,
    total,
    notes: body.notes
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const offerNumber = searchParams.get("offerNumber")?.trim();
    const format = searchParams.get("format")?.trim();

    if (!offerNumber) {
      return NextResponse.json(
        { message: "offerNumber als Query-Parameter fehlt." },
        { status: 400 }
      );
    }

    if (format && format !== "pdf") {
      return NextResponse.json(
        { message: "Ungültiges format. Erlaubt ist nur format=pdf." },
        { status: 400 }
      );
    }

    const offer = await getOffer(offerNumber);

    if (!offer) {
      return NextResponse.json({ message: "Angebot nicht gefunden." }, { status: 404 });
    }

    if (format === "pdf") {
      const pdfBuffer = await buildOfferPdfBuffer(offer);
      return new Response(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename=\"${offer.offerNumber}.pdf\"`
        }
      });
    }

    return NextResponse.json(offer);
  } catch {
    return NextResponse.json(
      { message: "Angebot konnte nicht geladen werden." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = await enforceRateLimit(`angebot:post:${ip}`, {
      windowMs: 10 * 60 * 1000,
      maxRequests: 60
    });

    if (!rate.allowed) {
      return NextResponse.json(
        { message: "Zu viele Anfragen. Bitte später erneut versuchen." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds)
          }
        }
      );
    }

    const body = createOfferRequestSchema.parse(await request.json());
    const offer = buildOfferPayload(body);

    await saveOffer(offer);

    let emailResult:
      | {
          sent: true;
          delivery: "smtp" | "dev-test-account";
          previewUrl?: string;
        }
      | {
          sent: false;
          reason: string;
        }
      | undefined;

    if (body.sendEmail) {
      const recipientEmail = body.recipientEmail ?? body.customerEmail;
      const pdfBuffer = await buildOfferPdfBuffer(offer);
      const sent = await sendOfferMail({
        offer,
        recipientEmail,
        emailSubject: body.emailSubject,
        pdfBuffer
      });

      if (sent.sent) {
        emailResult = {
          sent: true,
          delivery: sent.delivery,
          previewUrl: sent.previewUrl
        };
      } else {
        emailResult = { sent: false, reason: sent.reason };
      }
    }

    return NextResponse.json({
      ...offer,
      pdfUrl: `/api/angebot?offerNumber=${encodeURIComponent(offer.offerNumber)}&format=pdf`,
      email: emailResult
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { message: "Ungültiges JSON im Request-Body." },
        { status: 400 }
      );
    }

    if (error instanceof ZodError) {
      const firstIssue = error.issues[0];
      return NextResponse.json(
        { message: firstIssue?.message ?? "Ungültige Eingabedaten." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Angebot konnte nicht verarbeitet werden." },
      { status: 500 }
    );
  }
}
