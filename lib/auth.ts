import { cookies } from "next/headers";
import crypto from "crypto";
import { db } from "./db";

export type User = {
  id: number;
  email: string;
  name: string;
  goal_score: number;
};

export const SESSION_COOKIE = "ent_session";

export function createSession(userId: number): string {
  const token = crypto.randomBytes(32).toString("hex");
  db().prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").run(token, userId);
  return token;
}

export function destroySession(token: string) {
  db().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export async function currentUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = db()
    .prepare(
      `SELECT u.id, u.email, u.name, u.goal_score
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token) as User | undefined;
  return row ?? null;
}
