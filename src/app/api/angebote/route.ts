import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { getAuthCookieName, verifySessionToken } from "@/lib/auth";
import { listOffers } from "@/lib/offer-store";

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get(getAuthCookieName())?.value;

  if (!verifySessionToken(token)) {
    return NextResponse.json({ message: "Nicht autorisiert." }, { status: 401 });
  }

  const offers = await listOffers();
  return NextResponse.json({ offers });
}
