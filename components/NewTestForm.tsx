"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

type Subject = { id: string; name: string; type: string };
type Topic = { subject: string; topic_ru: string; label: string };
type Labels = {
  practice: string;
  mock: string;
  subject: string;
  start: string;
  chooseProfile: string;
  mockHint: string;
  practiceHint: string;
  topic: string;
  all: string;
};

function Form({ labels, subjects, topics }: { lang: string; labels: Labels; subjects: Subject[]; topics: Topic[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<"practice" | "mock">(params.get("tab") === "mock" ? "mock" : "practice");
  const [subject, setSubject] = useState(subjects[0]?.id || "");
  const [topic, setTopic] = useState("");
  const [profiles, setProfiles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const profileSubjects = subjects.filter((s) => s.type === "profile");
  const subjectTopics = topics.filter((tp) => tp.subject === subject);

  async function start() {
    setError(null);
    setLoading(true);
    const body =
      tab === "mock"
        ? { kind: "mock", profiles }
        : { kind: "practice", subject, topic: topic || undefined, count: 10 };
    const res = await fetch("/api/tests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setLoading(false);
    const data = await res.json().catch(() => ({}));
    if (res.ok) router.push(`/test/${data.id}`);
    else setError(data.error || "Error");
  }

  function toggleProfile(id: string) {
    setProfiles((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : prev.length < 2 ? [...prev, id] : prev
    );
  }

  return (
    <div className="card" style={{ maxWidth: 560, margin: "0 auto" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button className={`btn ${tab === "practice" ? "" : "secondary"}`} onClick={() => setTab("practice")}>
          {labels.practice}
        </button>
        <button className={`btn ${tab === "mock" ? "" : "secondary"}`} onClick={() => setTab("mock")}>
          {labels.mock}
        </button>
      </div>

      {tab === "practice" ? (
        <>
          <p className="muted">{labels.practiceHint}</p>
          <label>{labels.subject}</label>
          <select value={subject} onChange={(e) => { setSubject(e.target.value); setTopic(""); }}>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <label>{labels.topic}</label>
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">{labels.all}</option>
            {subjectTopics.map((tp) => (
              <option key={tp.topic_ru} value={tp.topic_ru}>
                {tp.label}
              </option>
            ))}
          </select>
        </>
      ) : (
        <>
          <p className="muted">{labels.mockHint}</p>
          <label>{labels.chooseProfile}</label>
          {profileSubjects.map((s) => (
            <div
              key={s.id}
              className={`option ${profiles.includes(s.id) ? "selected" : ""}`}
              onClick={() => toggleProfile(s.id)}
            >
              <span className="letter">{profiles.includes(s.id) ? "✓" : "○"}</span>
              <span>{s.name}</span>
            </div>
          ))}
        </>
      )}

      {error && <div className="error">{error}</div>}
      <p>
        <button className="btn" style={{ width: "100%" }} disabled={loading || (tab === "mock" && profiles.length === 0)} onClick={start}>
          {labels.start}
        </button>
      </p>
    </div>
  );
}

export default function NewTestForm(props: { lang: string; labels: Labels; subjects: Subject[]; topics: Topic[] }) {
  return (
    <Suspense>
      <Form {...props} />
    </Suspense>
  );
}
