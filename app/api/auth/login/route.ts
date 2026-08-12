import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const user = db()
    .prepare("SELECT id, password_hash FROM users WHERE email = ?")
    .get(String(email || "").toLowerCase()) as { id: number; password_hash: string } | undefined;
  if (!user || !bcrypt.compareSync(String(password || ""), user.password_hash)) {
    return NextResponse.json({ error: "Неверная почта или пароль" }, { status: 401 });
  }
  const token = createSession(user.id);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90 });
  return response;
}
