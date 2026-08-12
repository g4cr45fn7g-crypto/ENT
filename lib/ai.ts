import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";
import type { Lang } from "./i18n";

// ИИ-разбор ошибки: объясняет ученику, почему его ответ неверен и как решать правильно.
// Использует Claude Opus 5 с серверным fallback на случай отказа классификаторов.
export async function explainQuestion(
  attemptId: number,
  questionId: number,
  lang: Lang
): Promise<{ content: string; cached: boolean }> {
  const d = db();

  const cachedRow = d
    .prepare(
      "SELECT content FROM ai_reviews WHERE attempt_id = ? AND question_id = ? AND lang = ?"
    )
    .get(attemptId, questionId, lang) as { content: string } | undefined;
  if (cachedRow) return { content: cachedRow.content, cached: true };

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      lang === "kk"
        ? "AI түсіндірмесі қолжетімсіз: серверде ANTHROPIC_API_KEY орнатылмаған."
        : "ИИ-разбор недоступен: на сервере не задан ANTHROPIC_API_KEY."
    );
  }

  const row = d
    .prepare(
      `SELECT q.text_ru, q.text_kk, q.options_ru, q.options_kk, q.correct,
              q.topic_ru, q.topic_kk, q.subject, aq.answer
       FROM attempt_questions aq JOIN questions q ON q.id = aq.question_id
       WHERE aq.attempt_id = ? AND aq.question_id = ?`
    )
    .get(attemptId, questionId) as
    | {
        text_ru: string;
        text_kk: string;
        options_ru: string;
        options_kk: string;
        correct: number;
        topic_ru: string;
        topic_kk: string;
        subject: string;
        answer: number | null;
      }
    | undefined;
  if (!row) throw new Error("question not found in attempt");

  const text = lang === "kk" ? row.text_kk : row.text_ru;
  const options = JSON.parse(lang === "kk" ? row.options_kk : row.options_ru) as string[];
  const topic = lang === "kk" ? row.topic_kk : row.topic_ru;
  const letters = ["A", "B", "C", "D", "E"];
  const optionsText = options.map((o, i) => `${letters[i]}) ${o}`).join("\n");
  const studentAnswer =
    row.answer === null ? (lang === "kk" ? "жауап берілмеген" : "не ответил") : `${letters[row.answer]}) ${options[row.answer]}`;

  const system =
    lang === "kk"
      ? "Сен — ҰБТ-ға дайындалып жатқан оқушыға көмектесетін мейірімді репетиторсың. Қарапайым тілмен, қадам-қадаммен түсіндір. Жауабыңды қазақ тілінде жаз. Markdown қолдан. Қысқа әрі нақты бол: 150 сөзден аспа."
      : "Ты — доброжелательный репетитор, который помогает школьнику готовиться к ЕНТ. Объясняй простым языком, по шагам. Отвечай на русском. Используй Markdown. Будь кратким и конкретным: не больше 150 слов.";

  const user =
    lang === "kk"
      ? `Тақырып: ${topic}\n\nСұрақ:\n${text}\n\nНұсқалар:\n${optionsText}\n\nОқушының жауабы: ${studentAnswer}\nДұрыс жауап: ${letters[row.correct]}) ${options[row.correct]}\n\nОқушының жауабы неге қате екенін (немесе жауап бермегенін ескеріп) және дұрыс жауапқа қалай жетуге болатынын қадам-қадаммен түсіндір.`
      : `Тема: ${topic}\n\nВопрос:\n${text}\n\nВарианты:\n${optionsText}\n\nОтвет ученика: ${studentAnswer}\nПравильный ответ: ${letters[row.correct]}) ${options[row.correct]}\n\nОбъясни, почему ответ ученика неверный (или почему важно было ответить), и как по шагам прийти к правильному ответу.`;

  const client = new Anthropic();
  const response = await (client.beta.messages.create as (p: unknown) => Promise<Anthropic.Message>)({
    model: "claude-opus-5",
    max_tokens: 2048,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium" },
    system,
    messages: [{ role: "user", content: user }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error(
      lang === "kk" ? "AI бұл сұраққа түсіндірме бере алмады." : "ИИ не смог подготовить объяснение для этого вопроса."
    );
  }

  const content = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  if (!content) throw new Error("empty response");

  d.prepare(
    "INSERT OR REPLACE INTO ai_reviews (attempt_id, question_id, lang, content) VALUES (?, ?, ?, ?)"
  ).run(attemptId, questionId, lang, content);

  return { content, cached: false };
}
