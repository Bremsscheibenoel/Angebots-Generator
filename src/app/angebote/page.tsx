"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type OfferSummary = {
  offerNumber: string;
  createdAt: string;
  validUntil: string;
  customerName: string;
  total: number;
};

type AuthMode = "configured" | "dev-default" | "missing";

function euro(value: number): string {
  return `${value.toFixed(2)} €`;
}

export default function OffersPage() {
  const [password, setPassword] = useState("");
  const [offers, setOffers] = useState<OfferSummary[]>([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("missing");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAuthStatus = async () => {
    const response = await fetch("/api/auth/status", { cache: "no-store" });
    const data = (await response.json()) as { authenticated: boolean; mode: AuthMode };
    setAuthenticated(data.authenticated);
    setAuthMode(data.mode);
    return data.authenticated;
  };

  const loadOffers = async () => {
    const response = await fetch("/api/angebote", { cache: "no-store" });

    if (!response.ok) {
      throw new Error("Angebotsliste konnte nicht geladen werden.");
    }

    const data = (await response.json()) as { offers: OfferSummary[] };
    setOffers(data.offers);
  };

  useEffect(() => {
    const bootstrap = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const isAuthenticated = await loadAuthStatus();
        if (isAuthenticated) {
          await loadOffers();
        }
      } catch {
        setError("Status konnte nicht geladen werden.");
      } finally {
        setIsLoading(false);
      }
    };

    void bootstrap();
  }, []);

  const login = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });

      const data = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(data.message || "Login fehlgeschlagen.");
      }

      setAuthenticated(true);
      setPassword("");
      await loadOffers();
    } catch (unknownError) {
      if (unknownError instanceof Error) {
        setError(unknownError.message);
      } else {
        setError("Unbekannter Fehler beim Login.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    setError(null);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setAuthenticated(false);
      setOffers([]);
    } finally {
      setIsLoading(false);
    }
  };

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

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl p-6 md:p-10">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Angebots-Historie</h1>
        <Link href="/" className="text-sm text-slate-700 underline">
          Zurück zur Erstellung
        </Link>
      </div>

      {authMode === "dev-default" ? (
        <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
          Dev-Modus aktiv: Standardpasswort ist <strong>admin123</strong>. Für produktiven Betrieb
          bitte `ADMIN_PASSWORD` setzen.
        </p>
      ) : null}

      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-slate-600">Lade...</p>
      ) : authenticated ? (
        <section className="rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Gespeicherte Angebote</h2>
            <button
              type="button"
              onClick={logout}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              Logout
            </button>
          </div>

          {offers.length === 0 ? (
            <p className="text-sm text-slate-600">Noch keine Angebote gespeichert.</p>
          ) : (
            <div className="overflow-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2 pr-3">Angebot</th>
                    <th className="py-2 pr-3">Kunde</th>
                    <th className="py-2 pr-3">Erstellt</th>
                    <th className="py-2 pr-3">Gültig bis</th>
                    <th className="py-2 pr-3">Gesamt</th>
                    <th className="py-2">PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {offers.map((offer) => (
                    <tr key={offer.offerNumber} className="border-b border-slate-100">
                      <td className="py-2 pr-3 font-medium">{offer.offerNumber}</td>
                      <td className="py-2 pr-3">{offer.customerName}</td>
                      <td className="py-2 pr-3">
                        {new Date(offer.createdAt).toLocaleDateString("de-DE")}
                      </td>
                      <td className="py-2 pr-3">
                        {new Date(offer.validUntil).toLocaleDateString("de-DE")}
                      </td>
                      <td className="py-2 pr-3">{euro(offer.total)}</td>
                      <td className="py-2">
                        <button
                          type="button"
                          onClick={() => downloadPdf(offer.offerNumber)}
                          className="underline"
                        >
                          Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <form onSubmit={login} className="max-w-md rounded-xl bg-white p-6 shadow-sm">
          <label className="grid gap-2">
            <span className="text-sm font-medium">Admin-Passwort</span>
            <input
              type="password"
              className="rounded-md border border-slate-300 p-2"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button
            type="submit"
            className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
            disabled={isLoading}
          >
            Einloggen
          </button>
        </form>
      )}
    </main>
  );
}
