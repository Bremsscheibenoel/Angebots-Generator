import { createHmac, timingSafeEqual } from "node:crypto";

const AUTH_COOKIE_NAME = "ag_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET) {
    return process.env.AUTH_SECRET;
  }

  if (process.env.NODE_ENV !== "production") {
    return "dev-auth-secret-change-me";
  }

  throw new Error("AUTH_SECRET fehlt in Produktion.");
}

function getAdminPassword(): string | null {
  if (process.env.ADMIN_PASSWORD) {
    return process.env.ADMIN_PASSWORD;
  }

  if (process.env.NODE_ENV !== "production") {
    return "admin123";
  }

  return null;
}

function sign(value: string): string {
  return createHmac("sha256", getAuthSecret()).update(value).digest("hex");
}

function safeEquals(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);

  if (aBuffer.length !== bBuffer.length) {
    return false;
  }

  return timingSafeEqual(aBuffer, bBuffer);
}

export function getAuthCookieName(): string {
  return AUTH_COOKIE_NAME;
}

export function getSessionTtlSeconds(): number {
  return SESSION_TTL_SECONDS;
}

export function isAdminPasswordValid(password: string): boolean {
  const expected = getAdminPassword();

  if (!expected) {
    return false;
  }

  return safeEquals(password, expected);
}

export function createSessionToken(): string {
  const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
  const payload = String(expiresAt);
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export function verifySessionToken(token?: string): boolean {
  try {
    getAuthSecret();
  } catch {
    return false;
  }

  if (!token) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [payload, signature] = parts;
  const expectedSignature = sign(payload);

  if (!safeEquals(signature, expectedSignature)) {
    return false;
  }

  const expiresAt = Number(payload);
  if (Number.isNaN(expiresAt)) {
    return false;
  }

  return Date.now() < expiresAt;
}

export function getAuthMode(): "configured" | "dev-default" | "missing" {
  if (process.env.ADMIN_PASSWORD && process.env.AUTH_SECRET) {
    return "configured";
  }

  if (process.env.NODE_ENV !== "production") {
    return "dev-default";
  }

  return "missing";
}
