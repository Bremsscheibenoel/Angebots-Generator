import { NextResponse } from "next/server";

import {
  createSessionToken,
  getAuthCookieName,
  getAuthMode,
  getSessionTtlSeconds,
  isAdminPasswordValid
} from "@/lib/auth";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = await enforceRateLimit(`auth:login:${ip}`, {
      windowMs: 15 * 60 * 1000,
      maxRequests: 20
    });

    if (!rate.allowed) {
      return NextResponse.json(
        { message: "Zu viele Login-Versuche. Bitte später erneut versuchen." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds)
          }
        }
      );
    }

    const body = (await request.json()) as { password?: string };
    const password = body.password?.trim() || "";

    if (!password) {
      return NextResponse.json({ message: "Passwort fehlt." }, { status: 400 });
    }

    if (!isAdminPasswordValid(password)) {
      return NextResponse.json({ message: "Ungültiges Passwort." }, { status: 401 });
    }

    const response = NextResponse.json({
      authenticated: true,
      mode: getAuthMode()
    });

    response.cookies.set({
      name: getAuthCookieName(),
      value: createSessionToken(),
      httpOnly: true,
      sameSite: "strict",
      path: "/",
      maxAge: getSessionTtlSeconds(),
      secure: process.env.NODE_ENV === "production"
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Login fehlgeschlagen. Server-Konfiguration prüfen." },
      { status: 500 }
    );
  }
}
