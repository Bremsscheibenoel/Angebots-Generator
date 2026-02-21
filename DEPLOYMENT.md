# Deployment Schritt-für-Schritt (einfach)

Diese Anleitung ist für deinen aktuellen Stand optimiert.

## 1) Lokalen Check ausführen

```bash
npm run predeploy:check
```

Wenn hier Fehler kommen, erst beheben.

## 2) Git-Repository anlegen (falls noch nicht vorhanden)

```bash
git init
git add .
git commit -m "MVP bereit für Deployment"
```

## 3) Neues GitHub-Repository erstellen

- Auf github.com ein neues leeres Repo anlegen (ohne README).
- Danach die angezeigten Push-Befehle ausführen, z. B.:

```bash
git remote add origin <DEIN_GITHUB_REPO_URL>
git branch -M main
git push -u origin main
```

## 4) Projekt in Vercel importieren

- Bei vercel.com einloggen
- **Add New Project**
- GitHub-Repo auswählen
- Framework: **Next.js** (wird meist automatisch erkannt)

## 5) Environment Variables in Vercel setzen

Mindestens setzen:

- `ADMIN_PASSWORD`
- `AUTH_SECRET`
- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_COMPANY_NAME`
- `NEXT_PUBLIC_SUPPORT_EMAIL`

Für echten Mailversand zusätzlich:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`

Tipp: Werte aus `.env.production.local` übernehmen (Datei bleibt lokal und ist per `.gitignore` geschützt).

## 6) Deploy starten

- In Vercel auf **Deploy** klicken
- Auf grünes Deployment warten

## 7) Nachkontrolle (wichtig)

Im Browser:

- `https://<deine-domain>/api/health`

Erwartung:
- `status: ok`
- `services.api: ok`
- `services.storage: ok`
- `services.auth: configured`
- `services.smtp: configured` (nur wenn SMTP gesetzt)

## 8) Funktionen kurz testen

- Startseite öffnen und Angebot erstellen
- PDF herunterladen testen
- `/angebote` öffnen und mit Admin-Passwort einloggen
- Falls SMTP gesetzt: Mailversand testen
