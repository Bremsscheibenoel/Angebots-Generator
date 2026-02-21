import { NextResponse } from "next/server";

import { getAuthMode } from "@/lib/auth";
import { getOffer } from "@/lib/offer-store";
import { isStoreEncryptionEnabled } from "@/lib/store-crypto";

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.SMTP_FROM
  );
}

function getSmtpStatus(): "configured" | "dev-test-account" | "not-configured" {
  if (isSmtpConfigured()) {
    return "configured";
  }

  if (process.env.NODE_ENV !== "production") {
    return "dev-test-account";
  }

  return "not-configured";
}

function getRateLimitMode(): "distributed" | "in-memory" {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return "distributed";
  }

  return "in-memory";
}

export async function GET() {
  let storageReady = false;

  try {
    await getOffer("__healthcheck__");
    storageReady = true;
  } catch {
    storageReady = false;
  }

  const status = storageReady ? "ok" : "degraded";

  return NextResponse.json(
    {
      status,
      timestamp: new Date().toISOString(),
      services: {
        api: "ok",
        storage: storageReady ? "ok" : "error",
        storageEncryption: isStoreEncryptionEnabled() ? "enabled" : "disabled",
        smtp: getSmtpStatus(),
        auth: getAuthMode(),
        rateLimit: getRateLimitMode()
      }
    },
    { status: storageReady ? 200 : 503 }
  );
}
