"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { branding } from "@/lib/branding";

type Item = {
  description: string;
  quantity: number;
  unitPrice: number;
};

type OfferResponse = {
  offerNumber: string;
  createdAt: string;
  validUntil: string;
  customer: {
    name: string;
    email: string;
    address: string;
  };
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  total: number;
  notes: string;
  pdfUrl: string;
  email?: {
    sent: true;
    delivery: "smtp" | "dev-test-account";
    previewUrl?: string;
  } | {
    sent: false;
    reason: string;
  };
};

const defaultItem: Item = { description: "", quantity: 1, unitPrice: 0 };

export default function HomePage() {
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [notes, setNotes] = useState("Zahlbar innerhalb von 14 Tagen.");
  const [items, setItems] = useState<Item[]>([defaultItem]);
  const [result, setResult] = useState<OfferResponse | null>(null);
  const [sendEmail, setSendEmail] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const downloadPdf = async (offerNumber: string) => {
    setError(null);

    try {
      const response = await fetch(
        `/api/angebot?offerNumber=${encodeURIComponent(offerNumber)}&format=pdf`
      );

      const contentType = response.headers.get("content-type") || "";

      if (!response.ok || !contentType.includes("application/pdf")) {
        const bodyText = await response.text();
        throw new Error(bodyText || "PDF konnte nicht heruntergeladen werden.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${offerNumber}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (unknownError) {
      if (unknownError instanceof Error) {
        setError(unknownError.message);
      } else {
        setError("PDF konnte nicht heruntergeladen werden.");
      }
    }
  };

  const localTotal = useMemo(() => {
    return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  }, [items]);

  const updateItem = (index: number, patch: Partial<Item>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        return { ...item, ...patch };
      })
    );
  };

  const addItem = () => setItems((prev) => [...prev, { ...defaultItem }]);

  const removeItem = (index: number) => {
    setItems((prev) => {
      if (prev.length === 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/angebot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerAddress,
          notes,
          items,
          sendEmail,
          recipientEmail: recipientEmail || undefined,
          emailSubject: emailSubject || undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message ?? "Fehler beim Erstellen des Angebots");
      }

      setResult(data);
    } catch (unknownError) {
      if (unknownError instanceof Error) {
        setError(unknownError.message);
      } else {
        setError("Unbekannter Fehler");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl p-6 md:p-10">
      <h1 className="text-3xl font-bold">{branding.appName}</h1>
      <p className="mt-2 text-slate-600">
        Kundendaten eingeben, Positionen erfassen und für {branding.companyName} sofort eine Angebotsvorschau erhalten.
      </p>
      <div className="mt-3">
        <Link href="/angebote" className="text-sm text-slate-700 underline">
          Zur Angebots-Historie (Login)
        </Link>
      </div>

      <form onSubmit={submit} className="mt-8 grid gap-6 rounded-xl bg-white p-6 shadow-sm">
        <section className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1">
            <span className="text-sm font-medium">Kundenname</span>
            <input
              className="rounded-md border border-slate-300 p-2"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm font-medium">E-Mail</span>
            <input
              type="email"
              className="rounded-md border border-slate-300 p-2"
              value={customerEmail}
              onChange={(event) => setCustomerEmail(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-1 md:col-span-2">
            <span className="text-sm font-medium">Adresse</span>
            <input
              className="rounded-md border border-slate-300 p-2"
              value={customerAddress}
              onChange={(event) => setCustomerAddress(event.target.value)}
              required
            />
          </label>
        </section>

        <section className="grid gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Positionen</h2>
            <button
              type="button"
              onClick={addItem}
              className="rounded-md border border-slate-300 px-3 py-1 text-sm"
            >
              + Position
            </button>
          </div>

          {items.map((item, index) => (
            <div key={index} className="grid gap-2 md:grid-cols-[1fr_110px_140px_90px]">
              <input
                placeholder="Beschreibung"
                className="rounded-md border border-slate-300 p-2"
                value={item.description}
                onChange={(event) => updateItem(index, { description: event.target.value })}
                required
              />
              <input
                type="number"
                min={1}
                className="rounded-md border border-slate-300 p-2"
                value={item.quantity}
                onChange={(event) => updateItem(index, { quantity: Number(event.target.value) || 1 })}
                required
              />
              <input
                type="number"
                min={0}
                step="0.01"
                className="rounded-md border border-slate-300 p-2"
                value={item.unitPrice}
                onChange={(event) => updateItem(index, { unitPrice: Number(event.target.value) || 0 })}
                required
              />
              <button
                type="button"
                onClick={() => removeItem(index)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                Entfernen
              </button>
            </div>
          ))}

          <p className="text-sm text-slate-600">
            Zwischensumme lokal: <strong>{localTotal.toFixed(2)} €</strong>
          </p>
        </section>

        <section className="grid gap-1">
          <label className="text-sm font-medium">Notiz</label>
          <textarea
            className="min-h-24 rounded-md border border-slate-300 p-2"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </section>

        <section className="grid gap-3 rounded-lg border border-slate-200 p-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(event) => setSendEmail(event.target.checked)}
            />
            Angebot nach Erstellung per E-Mail senden
          </label>

          {sendEmail ? (
            <>
              <label className="grid gap-1">
                <span className="text-sm font-medium">Empfänger-E-Mail (optional)</span>
                <input
                  type="email"
                  className="rounded-md border border-slate-300 p-2"
                  value={recipientEmail}
                  onChange={(event) => setRecipientEmail(event.target.value)}
                  placeholder="Leer = Kunden-E-Mail"
                />
              </label>
              <label className="grid gap-1">
                <span className="text-sm font-medium">E-Mail-Betreff (optional)</span>
                <input
                  className="rounded-md border border-slate-300 p-2"
                  value={emailSubject}
                  onChange={(event) => setEmailSubject(event.target.value)}
                />
              </label>
            </>
          ) : null}
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
          >
            {isLoading ? "Erstelle Angebot..." : "Angebot erstellen"}
          </button>
          {error ? <span className="text-sm text-red-600">{error}</span> : null}
        </div>
      </form>

      <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">API-Vorschau (JSON)</h2>
        {result ? (
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            <button
              type="button"
              onClick={() => downloadPdf(result.offerNumber)}
              className="rounded-md border border-slate-300 px-3 py-2"
            >
              PDF herunterladen
            </button>
            {result.email ? (
              <>
                <span className={result.email.sent ? "text-green-700" : "text-amber-700"}>
                  {result.email.sent
                    ? result.email.delivery === "dev-test-account"
                      ? "E-Mail über Testkonto versendet."
                      : "E-Mail wurde versendet."
                    : `E-Mail nicht versendet: ${result.email.reason}`}
                </span>
                {result.email.sent && result.email.previewUrl ? (
                  <a
                    href={result.email.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md border border-slate-300 px-3 py-2"
                  >
                    Mail-Vorschau öffnen
                  </a>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
        <pre className="mt-3 overflow-auto rounded-md bg-slate-950 p-4 text-sm text-slate-100">
          {result ? JSON.stringify(result, null, 2) : "Noch kein Angebot erstellt."}
        </pre>
      </section>

      <footer className="mt-8 text-sm text-slate-500">
        Support: {branding.supportEmail}
      </footer>
    </main>
  );
}
