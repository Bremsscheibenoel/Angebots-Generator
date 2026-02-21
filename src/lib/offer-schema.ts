import { z } from "zod";

const itemSchema = z.object({
  description: z.string().trim().min(1, "Positionsbeschreibung fehlt."),
  quantity: z.number().positive("Menge muss größer als 0 sein."),
  unitPrice: z.number().min(0, "Einzelpreis darf nicht negativ sein.")
});

export const createOfferRequestSchema = z.object({
  customerName: z.string().trim().min(1, "Kundenname ist erforderlich."),
  customerEmail: z.string().trim().email("Ungültige E-Mail-Adresse."),
  customerAddress: z.string().trim().min(1, "Adresse ist erforderlich."),
  notes: z.string().trim().optional().default(""),
  items: z.array(itemSchema).min(1, "Mindestens eine Position ist erforderlich."),
  sendEmail: z.boolean().optional().default(false),
  recipientEmail: z.string().trim().email("Ungültige Empfänger-E-Mail.").optional(),
  emailSubject: z.string().trim().optional(),
  vatRate: z.number().min(0).max(1).optional().default(0.19)
});

export type CreateOfferRequest = z.infer<typeof createOfferRequestSchema>;

export type OfferItem = {
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type OfferData = {
  offerNumber: string;
  createdAt: string;
  validUntil: string;
  customer: {
    name: string;
    email: string;
    address: string;
  };
  items: OfferItem[];
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  total: number;
  notes: string;
};
