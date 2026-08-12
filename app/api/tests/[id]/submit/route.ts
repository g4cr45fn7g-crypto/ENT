import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { submitAttempt } from "@/lib/ent";

// POST /api/tests/:id/submit — body: { answers: { [questionId]: number | null } }
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  try {
    submitAttempt(user.id, Number(id), body.answers || {});
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}
