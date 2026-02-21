#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:3000}"
RECIPIENT="${MAIL_TEST_TO:-max@example.com}"

echo "Pruefe SMTP-Status via ${BASE_URL}/api/health"
health_response=$(curl -sS "${BASE_URL}/api/health")
smtp_status=$(echo "${health_response}" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(String(j?.services?.smtp ?? "unknown"));}catch{process.stdout.write("unknown");process.exit(1);}})')

if [[ "${smtp_status}" != "configured" ]]; then
  if [[ "${smtp_status}" != "dev-test-account" ]]; then
    echo "Fehler: SMTP ist nicht verfuegbar (services.smtp=${smtp_status})." >&2
    echo "Bitte SMTP_* Variablen setzen und den Dev-Server neu starten." >&2
    exit 1
  fi

  echo "Hinweis: Nutze automatisches Dev-Testkonto statt SMTP-Konfiguration."
fi

cat > /tmp/offer_mail_payload.json <<JSON
{
  "customerName": "Mail Test",
  "customerEmail": "${RECIPIENT}",
  "customerAddress": "Testweg 1, 12345 Teststadt",
  "notes": "Automatischer Mail-Smoketest.",
  "items": [
    { "description": "Testposition", "quantity": 1, "unitPrice": 10 }
  ],
  "sendEmail": true,
  "recipientEmail": "${RECIPIENT}",
  "emailSubject": "SMTP Smoke Test"
}
JSON

echo "Sende Mail-Smoketest an: ${BASE_URL}/api/angebot"
response=$(curl -sS -X POST "${BASE_URL}/api/angebot" \
  -H 'Content-Type: application/json' \
  --data-binary @/tmp/offer_mail_payload.json)

email_sent=$(echo "${response}" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(String(j?.email?.sent ?? "false"));}catch{process.stdout.write("false");process.exit(1);}})')
reason=$(echo "${response}" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(String(j?.email?.reason ?? ""));}catch{process.stdout.write("");process.exit(1);}})')
offer_number=$(echo "${response}" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(String(j?.offerNumber ?? ""));}catch{process.stdout.write("");process.exit(1);}})')
preview_url=$(echo "${response}" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(String(j?.email?.previewUrl ?? ""));}catch{process.stdout.write("");process.exit(1);}})')

if [[ -z "${offer_number}" ]]; then
  echo "Fehler: offerNumber fehlt in der API-Antwort." >&2
  echo "Antwort: ${response}" >&2
  exit 1
fi

if [[ "${email_sent}" != "true" ]]; then
  echo "Mailversand fehlgeschlagen: ${reason:-Unbekannter Grund}" >&2
  exit 1
fi

echo "Mail-Smoketest erfolgreich. Angebot: ${offer_number}, Empfaenger: ${RECIPIENT}"

if [[ -n "${preview_url}" ]]; then
  echo "Vorschau: ${preview_url}"
fi
