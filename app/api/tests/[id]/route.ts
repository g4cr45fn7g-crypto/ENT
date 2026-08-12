import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { currentLang } from "@/lib/i18n";
import { db } from "@/lib/db";

// GET /api/tests/:id — вопросы теста (без правильных ответов)
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const lang = await currentLang();

  const attempt = db()
    .prepare("SELECT id, kind, subject, duration_sec, finished_at, created_at FROM attempts WHERE id = ? AND user_id = ?")
    .get(Number(id), user.id) as
    | { id: number; kind: string; subject: string | null; duration_sec: number; finished_at: string | null; created_at: string }
    | undefined;
  if (!attempt) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (attempt.finished_at) return NextResponse.json({ error: "finished", id: attempt.id }, { status: 409 });

  const textCol = lang === "kk" ? "q.text_kk" : "q.text_ru";
  const optCol = lang === "kk" ? "q.options_kk" : "q.options_ru";
  const subjCol = lang === "kk" ? "s.name_kk" : "s.name_ru";
  const rows = db()
    .prepare(
      `SELECT q.id, ${textCol} AS text, ${optCol} AS options, ${subjCol} AS subject_name
       FROM attempt_questions aq
       JOIN questions q ON q.id = aq.question_id
       JOIN subjects s ON s.id = q.subject
       WHERE aq.attempt_id = ? ORDER BY aq.position`
    )
    .all(attempt.id) as { id: number; text: string; options: string; subject_name: string }[];

  // Оставшееся время с момента создания теста
  const createdMs = new Date(attempt.created_at.replace(" ", "T") + "Z").getTime();
  const elapsed = Math.floor((Date.now() - createdMs) / 1000);
  const remaining = Math.max(attempt.duration_sec - elapsed, 30);

  return NextResponse.json({
    id: attempt.id,
    kind: attempt.kind,
    remaining_sec: remaining,
    questions: rows.map((r) => ({
      id: r.id,
      text: r.text,
      subject: r.subject_name,
      options: JSON.parse(r.options) as string[],
    })),
  });
}
