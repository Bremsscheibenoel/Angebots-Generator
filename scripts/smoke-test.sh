#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:3000}"
PAYLOAD_FILE="/tmp/offer_payload.json"
RESPONSE_FILE="/tmp/offer_smoke_response.json"
HEADERS_FILE="/tmp/offer_smoke_headers.txt"

cat > "${PAYLOAD_FILE}" <<'JSON'
{
  "customerName": "Max Mustermann",
  "customerEmail": "max@example.com",
  "customerAddress": "Musterstrasse 1, 12345 Musterstadt",
  "notes": "Bitte bis Ende des Monats bestaetigen.",
  "items": [
    { "description": "Montagearbeiten", "quantity": 3, "unitPrice": 85.5 },
    { "description": "Materialpauschale", "quantity": 1, "unitPrice": 120 }
  ],
  "sendEmail": false
}
JSON

echo "Sende POST an: ${BASE_URL}/api/angebot"
post_status=$(curl -sS -D "${HEADERS_FILE}" -o "${RESPONSE_FILE}" -w '%{http_code}' -X POST "${BASE_URL}/api/angebot" \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json' \
  --data-binary @"${PAYLOAD_FILE}")

content_type=$(grep -i '^Content-Type:' "${HEADERS_FILE}" | tail -n1 | tr -d '\r' | awk '{print $2}')

if [[ "${post_status}" != "200" ]]; then
  echo "Fehler: POST lieferte HTTP ${post_status}." >&2
  cat "${RESPONSE_FILE}" >&2
  exit 1
fi

if [[ "${content_type}" != "application/json"* ]]; then
  echo "Fehler: Unerwarteter Content-Type (${content_type:-leer}) bei POST." >&2
  echo "Hinweis: Wenn zuvor npm run build lief, Dev-Server neu starten (npm run dev)." >&2
  head -c 500 "${RESPONSE_FILE}" >&2
  echo >&2
  exit 1
fi

response=$(cat "${RESPONSE_FILE}")

offer_number=$(echo "${response}" | sed -n 's/.*"offerNumber":"\([^"]*\)".*/\1/p')

if [[ -z "${offer_number}" ]]; then
  echo "Fehler: offerNumber fehlt in der API-Antwort." >&2
  echo "Antwort: ${response}" >&2
  exit 1
fi

pdf_path="/tmp/${offer_number}.pdf"

echo "Lade PDF: ${BASE_URL}/api/angebot?offerNumber=${offer_number}&format=pdf"
curl -sS "${BASE_URL}/api/angebot?offerNumber=${offer_number}&format=pdf" -o "${pdf_path}"

pdf_size=$(wc -c < "${pdf_path}")

echo "Offer: ${offer_number}"
echo "PDF: ${pdf_path} (${pdf_size} Bytes)"
