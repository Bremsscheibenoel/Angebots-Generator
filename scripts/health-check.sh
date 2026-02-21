#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:3000}"

echo "Health-Check gegen: ${BASE_URL}/api/health"
curl -sS "${BASE_URL}/api/health"
echo
