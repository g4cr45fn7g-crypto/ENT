"use client";
import { useState } from "react";

const LETTERS = ["A", "B", "C", "D", "E"];

type Q = {
  id: number;
  text: string;
  topic: string;
  options: string[];
  correct: number;
  answer: number | null;
};

export default function ResultQuestion({
  attemptId,
  index,
  question,
  initialReview,
  labels,
}: {
  attemptId: number;
  index: number;
  question: Q;
  initialReview: string | null;
  labels: { aiExplain: string; aiLoading: string; yourAnswer: string; correctAnswer: string; notAnswered: string };
}) {
  const [review, setReview] = useState<string | null>(initialReview);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isCorrect = question.answer === question.correct;

  async function explain() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/tests/${attemptId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: question.id }),
    });
    setLoading(false);
    const data = await res.json().catch(() => ({}));
    if (res.ok) setReview(data.content);
    else setError(data.error || "AI error");
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <strong>№{index + 1}</strong>
        <span className={`badge ${isCorrect ? "ok" : "bad"}`}>
          {isCorrect ? "✓" : "✗"} {question.topic}
        </span>
      </div>
      <p style={{ whiteSpace: "pre-wrap" }}>{question.text}</p>
      {question.options.map((opt, i) => {
        let cls = "option";
        if (i === question.correct) cls += " correct";
        else if (i === question.answer) cls += " wrong";
        return (
          <div key={i} className={cls} style={{ cursor: "default" }}>
            <span className="letter">{LETTERS[i]})</span>
            <span>{opt}</span>
          </div>
        );
      })}
      {question.answer === null && <p className="muted">{labels.notAnswered}</p>}

      {!isCorrect && !review && (
        <p>
          <button className="btn small" onClick={explain} disabled={loading}>
            {loading ? labels.aiLoading : `🤖 ${labels.aiExplain}`}
          </button>
        </p>
      )}
      {error && <div className="error">{error}</div>}
      {review && <div className="ai-box">{review}</div>}
    </div>
  );
}
