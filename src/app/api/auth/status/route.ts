import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { getAuthCookieName, getAuthMode, verifySessionToken } from "@/lib/auth";

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get(getAuthCookieName())?.value;

  return NextResponse.json({
    authenticated: verifySessionToken(token),
    mode: getAuthMode()
  });
}
