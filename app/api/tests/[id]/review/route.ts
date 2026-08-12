import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { currentLang } from "@/lib/i18n";
import { db } from "@/lib/db";
import { explainQuestion } from "@/lib/ai";

// POST /api/tests/:id/review — body: { questionId } → ИИ-объяснение ошибки
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const lang = await currentLang();
  const { questionId } = await req.json().catch(() => ({}));

  const attempt = db()
    .prepare("SELECT id FROM attempts WHERE id = ? AND user_id = ? AND finished_at IS NOT NULL")
    .get(Number(id), user.id);
  if (!attempt) return NextResponse.json({ error: "not found" }, { status: 404 });

  try {
    const { content } = await explainQuestion(Number(id), Number(questionId), lang);
    return NextResponse.json({ content });
  } catch (e) {
    const message = e instanceof Error ? e.message : "AI error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
