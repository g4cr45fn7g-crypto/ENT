"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Question = { id: number; text: string; subject: string; options: string[] };
type TestData = { id: number; kind: string; remaining_sec: number; questions: Question[] };

const LETTERS = ["A", "B", "C", "D", "E"];

export default function TestRunner({
  id,
  labels,
}: {
  id: number;
  labels: { finish: string; next: string; prev: string; timeLeft: string };
}) {
  const router = useRouter();
  const [data, setData] = useState<TestData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const submittingRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const submit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    await fetch(`/api/tests/${id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: answersRef.current }),
    });
    router.push(`/results/${id}`);
  }, [id, router]);

  useEffect(() => {
    fetch(`/api/tests/${id}`)
      .then(async (r) => {
        if (r.status === 409) {
          router.replace(`/results/${id}`);
          return null;
        }
        if (!r.ok) throw new Error("load failed");
        return r.json();
      })
      .then((d: TestData | null) => {
        if (d) {
          setData(d);
          setTimeLeft(d.remaining_sec);
        }
      })
      .catch(() => setError("Не удалось загрузить тест / Тест жүктелмеді"));
  }, [id, router]);

  useEffect(() => {
    if (!data) return;
    const timer = setInterval(() => {
      setTimeLeft((s) => {
        if (s <= 1) {
          clearInterval(timer);
          submit();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [data, submit]);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <p className="muted">…</p>;

  const q = data.questions[current];
  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, "0");

  return (
    <div className="card" style={{ maxWidth: 700, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="muted">
          {current + 1} / {data.questions.length} · {q.subject}
        </span>
        <span className={`timer ${timeLeft < 60 ? "low" : ""}`}>
          {labels.timeLeft}: {mm}:{ss}
        </span>
      </div>

      <div className="qnav">
        {data.questions.map((qq, i) => (
          <button
            key={qq.id}
            className={`${answers[qq.id] !== undefined ? "answered" : ""} ${i === current ? "current" : ""}`}
            onClick={() => setCurrent(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <p style={{ fontSize: 17, whiteSpace: "pre-wrap" }}>{q.text}</p>

      {q.options.map((opt, i) => (
        <div
          key={i}
          className={`option ${answers[q.id] === i ? "selected" : ""}`}
          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
        >
          <span className="letter">{LETTERS[i]})</span>
          <span>{opt}</span>
        </div>
      ))}

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18 }}>
        <button className="btn secondary" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>
          ← {labels.prev}
        </button>
        {current < data.questions.length - 1 ? (
          <button className="btn" onClick={() => setCurrent((c) => c + 1)}>
            {labels.next} →
          </button>
        ) : (
          <button className="btn" onClick={submit}>
            {labels.finish}
          </button>
        )}
      </div>
    </div>
  );
}
