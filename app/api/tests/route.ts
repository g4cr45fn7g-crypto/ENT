import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { createMockAttempt, createPracticeAttempt } from "@/lib/ent";

// POST /api/tests — создать тест
// body: { kind: "practice", subject, topic?, count? } | { kind: "mock", profiles: [..2 предмета] }
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  try {
    if (body.kind === "mock") {
      const profiles: string[] = Array.isArray(body.profiles) ? body.profiles.slice(0, 2) : [];
      const id = createMockAttempt(user.id, profiles);
      return NextResponse.json({ id });
    }
    if (body.kind === "practice" && typeof body.subject === "string") {
      const id = createPracticeAttempt(
        user.id,
        body.subject,
        typeof body.topic === "string" && body.topic ? body.topic : undefined,
        Number(body.count) > 0 ? Math.min(Number(body.count), 40) : 10
      );
      return NextResponse.json({ id });
    }
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Не удалось создать тест (нет вопросов по выбранным условиям)" }, { status: 400 });
  }
}
