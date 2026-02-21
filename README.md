# Angebots-Generator (MVP)

Einfache Micro-SaaS-Startversion für Handwerksbetriebe.

## Was die App kann

- Kundendaten erfassen (Name, E-Mail, Adresse)
- Angebotspositionen erfassen (Beschreibung, Menge, Einzelpreis)
- Zwischensumme lokal anzeigen
- Angebotsvorschau über API erzeugen
- Netto, MwSt. (19 %) und Gesamtsumme berechnen
- Serverseitige Eingabevalidierung mit Zod
- Angebote lokal als Historie speichern (JSON-Datei)
- PDF-Download für jedes gespeicherte Angebot
- Optionaler E-Mail-Versand mit PDF-Anhang (SMTP)
- Admin-Login und geschützte Angebots-Historie unter `/angebote`
- Konfigurierbares Branding über Environment-Variablen

## Technik

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS

## Lokal starten

1. Abhängigkeiten installieren:

   ```bash
   npm install
   ```

2. Entwicklungsserver starten:

   ```bash
   npm run dev
   ```

3. Im Browser öffnen:

   ```
   http://localhost:3000
   ```

## API

- Endpoint: `POST /api/angebot`
- Erwartet JSON mit Kundendaten, Notiz und Positionen
- Optional: `sendEmail`, `recipientEmail`, `emailSubject`
- Antwortet mit Angebotsnummer, Datumswerten, Summen, `pdfUrl` und optionalem E-Mail-Status
- Rate-Limit aktiv (Schutz vor API-Missbrauch)

- Endpoint: `GET /api/angebot?offerNumber=<ID>`
   - Liefert ein gespeichertes Angebot als JSON

- Endpoint: `GET /api/angebot?offerNumber=<ID>&format=pdf`
   - Liefert die PDF-Datei des gespeicherten Angebots

- Endpoint: `GET /api/health`
    - Liefert Schnellstatus für API, Storage, SMTP und Auth-Konfiguration

- Endpoint: `POST /api/auth/login`
   - Erwartet `{ "password": "..." }` und setzt Session-Cookie
   - Rate-Limit aktiv (Schutz vor Brute-Force)

- Endpoint: `POST /api/auth/logout`
   - Löscht Session-Cookie

- Endpoint: `GET /api/auth/status`
   - Liefert Login-Status und Auth-Modus

- Endpoint: `GET /api/angebote`
   - Liefert Angebots-Historie (nur mit gültiger Session)

Schnelltest:

```bash
npm run health:check
```

End-to-End-Smoketest (POST + PDF):

```bash
npm run smoke:test
```

Hinweis: Falls direkt davor `npm run build` lief und der Dev-Server Fehlerseiten liefert, den Dev-Server einmal neu starten (`npm run dev`).

Mail-Smoketest (SMTP muss aktiv konfiguriert sein):

```bash
# optionaler Empfaenger fuer den Test
export MAIL_TEST_TO=max@example.com
npm run smoke:mail
```

Hinweis: Im Dev-Modus nutzt die App automatisch ein Test-Mailkonto (`services.smtp = dev-test-account`), falls keine SMTP-Daten gesetzt sind. Der Mail-Smoketest gibt dann eine Vorschau-URL aus.

Optional mit eigener Base-URL:

```bash
bash scripts/health-check.sh http://localhost:3001
bash scripts/smoke-test.sh http://localhost:3001
bash scripts/smoke-mail.sh http://localhost:3001
```

## SMTP-Konfiguration (optional)

Für den Mailversand diese Umgebungsvariablen setzen:

```bash
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

# Admin-Login
ADMIN_PASSWORD=
AUTH_SECRET=
OFFER_DATA_ENCRYPTION_KEY=

# optional: verteiltes Rate-Limit
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Branding
NEXT_PUBLIC_APP_NAME=Angebots-Generator
NEXT_PUBLIC_COMPANY_NAME=Muster Handwerk GmbH
NEXT_PUBLIC_SUPPORT_EMAIL=kontakt@example.com

# optional: Gueltigkeit in Tagen (Standard: 14)
OFFER_VALID_DAYS=14

# optional: Empfaenger fuer npm run smoke:mail
MAIL_TEST_TO=max@example.com
```

## Deployment (Vercel)

1. Repository nach GitHub pushen.
2. In Vercel neues Projekt aus dem Repository importieren.
3. In Vercel unter Project Settings → Environment Variables mindestens setzen:
   - `ADMIN_PASSWORD`
   - `AUTH_SECRET`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (wenn echter Mailversand gewünscht)
   - optional die `NEXT_PUBLIC_*` Branding-Variablen
4. Deploy auslösen.
5. Nach Deployment `GET /api/health` prüfen (sollte `status: ok` liefern).

### Produktion für dich vorbereitet

- Lokale Datei `.env.production.local` wurde erzeugt.
- Sichere Werte für `ADMIN_PASSWORD` und `AUTH_SECRET` sind bereits gesetzt.
- Vor Deployment bitte nur noch echte SMTP-Werte eintragen, wenn Mailversand aktiv sein soll.

### Automatischer Pre-Deploy-Check

```bash
npm run predeploy:check
```

Der Check prüft Pflichtvariablen und startet anschließend einen Build.

## Hinweis zum Admin-Login

- Lokal ist `ADMIN_PASSWORD=admin123` in `.env.local` gesetzt.
- In Produktion unbedingt eigenes starkes Passwort und eigenes `AUTH_SECRET` verwenden.

## Security-Überblick

- Signierte Admin-Session-Cookies (`httpOnly`, `secure`, `sameSite=strict`).
- Sicherheits-Header per Middleware (u. a. CSP, X-Frame-Options, Referrer-Policy).
- Rate-Limits auf `/api/auth/login` und `POST /api/angebot` (optional verteilt via Upstash).
- Keine unsicheren Secret-Fallbacks in Produktion für `AUTH_SECRET`.
- Hochentropische Angebotsnummern (UUID-basiert).
- Optionale Verschlüsselung gespeicherter Angebotsdaten via `OFFER_DATA_ENCRYPTION_KEY`.
