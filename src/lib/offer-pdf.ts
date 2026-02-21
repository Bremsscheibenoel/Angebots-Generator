import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import type { OfferData } from "@/lib/offer-schema";

function euro(amount: number): string {
  return `${amount.toFixed(2)} €`;
}

export async function buildOfferPdfBuffer(offer: OfferData): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const marginX = 50;
  let y = height - 55;

  const drawLine = (text: string, size = 11, isBold = false) => {
    if (y < 60) {
      y = 60;
    }

    page.drawText(text, {
      x: marginX,
      y,
      size,
      font: isBold ? bold : regular,
      color: rgb(0.1, 0.1, 0.1),
      maxWidth: width - marginX * 2
    });
    y -= size + 6;
  };

  drawLine("Angebot", 18, true);
  y -= 8;
  drawLine(`Angebotsnummer: ${offer.offerNumber}`);
  drawLine(`Erstellt am: ${new Date(offer.createdAt).toLocaleDateString("de-DE")}`);
  drawLine(`Gültig bis: ${new Date(offer.validUntil).toLocaleDateString("de-DE")}`);
  y -= 10;

  drawLine("Kunde", 12, true);
  drawLine(offer.customer.name);
  drawLine(offer.customer.email);
  drawLine(offer.customer.address);
  y -= 10;

  drawLine("Positionen", 12, true);
  offer.items.forEach((item, index) => {
    drawLine(
      `${index + 1}. ${item.description} | Menge: ${item.quantity} | EP: ${euro(item.unitPrice)} | Gesamt: ${euro(item.lineTotal)}`
    );
  });

  y -= 6;
  drawLine(`Zwischensumme: ${euro(offer.subtotal)}`);
  drawLine(`MwSt. (${Math.round(offer.vatRate * 100)} %): ${euro(offer.vatAmount)}`);
  drawLine(`Gesamt: ${euro(offer.total)}`, 12, true);

  if (offer.notes) {
    y -= 10;
    drawLine("Hinweise", 12, true);
    drawLine(offer.notes);
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
