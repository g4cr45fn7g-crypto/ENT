import { NextResponse } from "next/server";
import { LANG_COOKIE } from "@/lib/i18n";

export async function POST(req: Request) {
  const { lang } = await req.json().catch(() => ({}));
  const value = lang === "kk" ? "kk" : "ru";
  const response = NextResponse.json({ ok: true });
  response.cookies.set(LANG_COOKIE, value, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  return response;
}
