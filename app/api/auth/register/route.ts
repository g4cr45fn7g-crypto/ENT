import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password, name } = await req.json().catch(() => ({}));
  if (!email || !password || !name || String(password).length < 6) {
    return NextResponse.json({ error: "Заполните все поля (пароль от 6 символов)" }, { status: 400 });
  }
  const existing = db().prepare("SELECT id FROM users WHERE email = ?").get(String(email).toLowerCase());
  if (existing) {
    return NextResponse.json({ error: "Пользователь с такой почтой уже существует" }, { status: 409 });
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const res = db()
    .prepare("INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)")
    .run(String(email).toLowerCase(), String(name), hash);
  const token = createSession(Number(res.lastInsertRowid));
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90 });
  return response;
}
