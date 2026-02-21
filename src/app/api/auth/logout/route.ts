import { NextResponse } from "next/server";

import { getAuthCookieName } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ authenticated: false });

  response.cookies.set({
    name: getAuthCookieName(),
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production"
  });

  return response;
}
