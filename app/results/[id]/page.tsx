import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { currentLang, t } from "@/lib/i18n";
import { db } from "@/lib/db";
import ResultQuestion from "@/components/ResultQuestion";

export const dynamic = "force-dynamic";

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const lang = await currentLang();
  const d = t(lang);

  const attempt = db()
    .prepare("SELECT * FROM attempts WHERE id = ? AND user_id = ? AND finished_at IS NOT NULL")
    .get(Number(id), user.id) as
    | { id: number; kind: string; total: number; correct_count: number }
    | undefined;
  if (!attempt) notFound();

  const textCol = lang === "kk" ? "q.text_kk" : "q.text_ru";
  const optCol = lang === "kk" ? "q.options_kk" : "q.options_ru";
  const topicCol = lang === "kk" ? "q.topic_kk" : "q.topic_ru";
  const rows = db()
    .prepare(
      `SELECT q.id, ${textCol} AS text, ${optCol} AS options, ${topicCol} AS topic,
              q.correct, aq.answer, aq.is_correct
       FROM attempt_questions aq JOIN questions q ON q.id = aq.question_id
       WHERE aq.attempt_id = ? ORDER BY aq.position`
    )
    .all(attempt.id) as {
    id: number;
    text: string;
    options: string;
    topic: string;
    correct: number;
    answer: number | null;
    is_correct: number | null;
  }[];

  // Уже сохранённые ИИ-разборы — показываем сразу
  const reviews = db()
    .prepare("SELECT question_id, content FROM ai_reviews WHERE attempt_id = ? AND lang = ?")
    .all(attempt.id, lang) as { question_id: number; content: string }[];
  const reviewMap = new Map(reviews.map((r) => [r.question_id, r.content]));

  const pct = attempt.total ? Math.round((attempt.correct_count / attempt.total) * 100) : 0;

  return (
    <>
      <div className="card" style={{ textAlign: "center" }}>
        <h1 style={{ marginBottom: 4 }}>{d.result}</h1>
        <div className="stat-big">
          {attempt.correct_count} / {attempt.total}
        </div>
        <p className="muted">
          {d.accuracy}: {pct}%
        </p>
        <p>
          <Link href="/dashboard" className="btn secondary">
            {d.dashboard}
          </Link>{" "}
          <Link href="/new-test" className="btn">
            {d.newTest}
          </Link>
        </p>
      </div>

      {rows.map((r, i) => (
        <ResultQuestion
          key={r.id}
          attemptId={attempt.id}
          index={i}
          question={{
            id: r.id,
            text: r.text,
            topic: r.topic,
            options: JSON.parse(r.options) as string[],
            correct: r.correct,
            answer: r.answer,
          }}
          initialReview={reviewMap.get(r.id) ?? null}
          labels={{
            aiExplain: d.aiExplain,
            aiLoading: d.aiLoading,
            yourAnswer: d.yourAnswer,
            correctAnswer: d.correctAnswer,
            notAnswered: d.notAnswered,
          }}
        />
      ))}
    </>
  );
}
