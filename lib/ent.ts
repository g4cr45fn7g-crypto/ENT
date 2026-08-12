import { db } from "./db";

// Полный формат ЕНТ (целевые количества вопросов; при малом банке берём сколько есть)
export const MOCK_TARGET: Record<string, number> = {
  history: 20,
  matgram: 10,
  reading: 10,
  profile: 40, // на каждый профильный предмет
};
export const SECONDS_PER_QUESTION = 120; // ~2 минуты на вопрос

export type QuestionRow = {
  id: number;
  subject: string;
  topic_ru: string;
  topic_kk: string;
  text_ru: string;
  text_kk: string;
  options_ru: string;
  options_kk: string;
  correct: number;
};

function sample(subject: string, limit: number, topic?: string): QuestionRow[] {
  if (topic) {
    return db()
      .prepare(
        "SELECT * FROM questions WHERE subject = ? AND topic_ru = ? ORDER BY RANDOM() LIMIT ?"
      )
      .all(subject, topic, limit) as QuestionRow[];
  }
  return db()
    .prepare("SELECT * FROM questions WHERE subject = ? ORDER BY RANDOM() LIMIT ?")
    .all(subject, limit) as QuestionRow[];
}

export function createPracticeAttempt(
  userId: number,
  subject: string,
  topic?: string,
  count = 10
): number {
  const qs = sample(subject, count, topic);
  if (qs.length === 0) throw new Error("no questions");
  return insertAttempt(userId, "practice", subject, qs);
}

export function createMockAttempt(userId: number, profiles: string[]): number {
  const qs: QuestionRow[] = [
    ...sample("history", MOCK_TARGET.history),
    ...sample("reading", MOCK_TARGET.reading),
    ...sample("matgram", MOCK_TARGET.matgram),
    ...profiles.flatMap((p) => sample(p, MOCK_TARGET.profile)),
  ];
  if (qs.length === 0) throw new Error("no questions");
  return insertAttempt(userId, "mock", null, qs);
}

function insertAttempt(
  userId: number,
  kind: "practice" | "mock",
  subject: string | null,
  qs: QuestionRow[]
): number {
  const d = db();
  const duration = qs.length * SECONDS_PER_QUESTION;
  const res = d
    .prepare(
      "INSERT INTO attempts (user_id, kind, subject, duration_sec, total) VALUES (?, ?, ?, ?, ?)"
    )
    .run(userId, kind, subject, duration, qs.length);
  const attemptId = Number(res.lastInsertRowid);
  const ins = d.prepare(
    "INSERT INTO attempt_questions (attempt_id, question_id, position) VALUES (?, ?, ?)"
  );
  const tx = d.transaction(() => {
    qs.forEach((q, i) => ins.run(attemptId, q.id, i));
  });
  tx();
  return attemptId;
}

export function submitAttempt(
  userId: number,
  attemptId: number,
  answers: Record<string, number | null>
) {
  const d = db();
  const attempt = d
    .prepare("SELECT * FROM attempts WHERE id = ? AND user_id = ?")
    .get(attemptId, userId) as { id: number; finished_at: string | null } | undefined;
  if (!attempt) throw new Error("not found");
  if (attempt.finished_at) return; // уже завершён

  const rows = d
    .prepare(
      `SELECT aq.question_id, q.correct FROM attempt_questions aq
       JOIN questions q ON q.id = aq.question_id WHERE aq.attempt_id = ?`
    )
    .all(attemptId) as { question_id: number; correct: number }[];

  const upd = d.prepare(
    "UPDATE attempt_questions SET answer = ?, is_correct = ? WHERE attempt_id = ? AND question_id = ?"
  );
  let correctCount = 0;
  const tx = d.transaction(() => {
    for (const r of rows) {
      const a = answers[String(r.question_id)];
      const answer = typeof a === "number" ? a : null;
      const ok = answer !== null && answer === r.correct ? 1 : 0;
      if (ok) correctCount++;
      upd.run(answer, ok, attemptId, r.question_id);
    }
    d.prepare(
      "UPDATE attempts SET finished_at = datetime('now'), correct_count = ? WHERE id = ?"
    ).run(correctCount, attemptId);
  });
  tx();
}

// ---- Статистика для кабинета ----

export function subjectStats(userId: number) {
  return db()
    .prepare(
      `SELECT q.subject,
              COUNT(*) AS answered,
              SUM(aq.is_correct) AS correct
       FROM attempt_questions aq
       JOIN attempts a ON a.id = aq.attempt_id
       JOIN questions q ON q.id = aq.question_id
       WHERE a.user_id = ? AND a.finished_at IS NOT NULL
       GROUP BY q.subject`
    )
    .all(userId) as { subject: string; answered: number; correct: number }[];
}

export function weakTopics(userId: number, lang: "ru" | "kk", limit = 5) {
  const col = lang === "kk" ? "q.topic_kk" : "q.topic_ru";
  return db()
    .prepare(
      `SELECT ${col} AS topic, q.subject,
              COUNT(*) AS answered,
              SUM(aq.is_correct) AS correct
       FROM attempt_questions aq
       JOIN attempts a ON a.id = aq.attempt_id
       JOIN questions q ON q.id = aq.question_id
       WHERE a.user_id = ? AND a.finished_at IS NOT NULL
       GROUP BY ${col}, q.subject
       HAVING COUNT(*) >= 2
       ORDER BY (CAST(SUM(aq.is_correct) AS REAL) / COUNT(*)) ASC
       LIMIT ?`
    )
    .all(userId, limit) as { topic: string; subject: string; answered: number; correct: number }[];
}

export function recentAttempts(userId: number, limit = 10) {
  return db()
    .prepare(
      `SELECT id, kind, subject, created_at, finished_at, total, correct_count
       FROM attempts WHERE user_id = ? AND finished_at IS NOT NULL
       ORDER BY id DESC LIMIT ?`
    )
    .all(userId, limit) as {
    id: number;
    kind: string;
    subject: string | null;
    created_at: string;
    finished_at: string;
    total: number;
    correct_count: number;
  }[];
}

// Прогноз балла ЕНТ: средняя точность последних пробных (или всех) тестов × 140
export function projectedScore(userId: number): number | null {
  const rows = db()
    .prepare(
      `SELECT total, correct_count FROM attempts
       WHERE user_id = ? AND finished_at IS NOT NULL
       ORDER BY id DESC LIMIT 5`
    )
    .all(userId) as { total: number; correct_count: number }[];
  if (rows.length === 0) return null;
  const acc =
    rows.reduce((s, r) => s + (r.total ? r.correct_count / r.total : 0), 0) / rows.length;
  return Math.round(acc * 140);
}
