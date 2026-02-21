#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${1:-.env.production.local}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Fehler: ${ENV_FILE} wurde nicht gefunden." >&2
  echo "Lege die Datei an (z. B. aus .env.production.example) und führe den Check erneut aus." >&2
  exit 1
fi

while IFS= read -r line || [[ -n "${line}" ]]; do
  trimmed="${line#${line%%[![:space:]]*}}"

  if [[ -z "${trimmed}" || "${trimmed}" == \#* ]]; then
    continue
  fi

  key="${trimmed%%=*}"
  value="${trimmed#*=}"

  if [[ "${value}" =~ ^\".*\"$ ]]; then
    value="${value:1:${#value}-2}"
  fi

  export "${key}=${value}"
done < "${ENV_FILE}"

required_vars=(
  ADMIN_PASSWORD
  AUTH_SECRET
  OFFER_DATA_ENCRYPTION_KEY
  NEXT_PUBLIC_APP_NAME
  NEXT_PUBLIC_COMPANY_NAME
  NEXT_PUBLIC_SUPPORT_EMAIL
)

recommended_vars=(
  SMTP_HOST
  SMTP_PORT
  SMTP_USER
  SMTP_PASS
  SMTP_FROM
)

missing_required=()
for var_name in "${required_vars[@]}"; do
  if [[ -z "${!var_name:-}" ]]; then
    missing_required+=("${var_name}")
  fi
done

if (( ${#missing_required[@]} > 0 )); then
  echo "Fehler: Pflichtvariablen fehlen in ${ENV_FILE}:" >&2
  printf ' - %s\n' "${missing_required[@]}" >&2
  exit 1
fi

if (( ${#ADMIN_PASSWORD} < 12 )); then
  echo "Fehler: ADMIN_PASSWORD sollte mindestens 12 Zeichen haben." >&2
  exit 1
fi

if (( ${#AUTH_SECRET} < 32 )); then
  echo "Fehler: AUTH_SECRET sollte mindestens 32 Zeichen haben." >&2
  exit 1
fi

if ! [[ "${OFFER_DATA_ENCRYPTION_KEY}" =~ ^[a-fA-F0-9]{64}$ ]]; then
  echo "Fehler: OFFER_DATA_ENCRYPTION_KEY muss 64 Hex-Zeichen haben." >&2
  exit 1
fi

missing_recommended=()
for var_name in "${recommended_vars[@]}"; do
  if [[ -z "${!var_name:-}" ]]; then
    missing_recommended+=("${var_name}")
  fi
done

if (( ${#missing_recommended[@]} > 0 )); then
  echo "Hinweis: SMTP ist nicht vollständig gesetzt. Mailversand bleibt eingeschränkt." >&2
  printf ' - %s\n' "${missing_recommended[@]}" >&2
fi

if [[ -z "${UPSTASH_REDIS_REST_URL:-}" || -z "${UPSTASH_REDIS_REST_TOKEN:-}" ]]; then
  echo "Hinweis: Upstash nicht gesetzt. Rate-Limit läuft im In-Memory-Modus." >&2
fi

echo "Pre-Deploy-Check: Build wird geprüft..."
npm run build

echo "Pre-Deploy-Check erfolgreich abgeschlossen."
