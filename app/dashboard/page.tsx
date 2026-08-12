import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { currentLang, t } from "@/lib/i18n";
import { db } from "@/lib/db";
import { projectedScore, recentAttempts, subjectStats, weakTopics } from "@/lib/ent";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const lang = await currentLang();
  const d = t(lang);

  const stats = subjectStats(user.id);
  const weak = weakTopics(user.id, lang);
  const recent = recentAttempts(user.id);
  const projected = projectedScore(user.id);
  const subjects = db()
    .prepare("SELECT id, name_ru, name_kk FROM subjects")
    .all() as { id: string; name_ru: string; name_kk: string }[];
  const subjName = (id: string | null) => {
    if (!id) return lang === "kk" ? "Байқау ҰБТ" : "Пробный ЕНТ";
    const s = subjects.find((x) => x.id === id);
    return s ? (lang === "kk" ? s.name_kk : s.name_ru) : id;
  };

  return (
    <>
      <h1>
        {d.hello}, {user.name}!
      </h1>

      <div className="grid2">
        <div className="card">
          <h2>{d.projected}</h2>
          {projected !== null ? (
            <>
              <div className="stat-big">{projected} / 140</div>
              <div className="progressbar" style={{ margin: "10px 0" }}>
                <div style={{ width: `${Math.min((projected / user.goal_score) * 100, 100)}%` }} />
              </div>
              <div className="muted">
                {d.goal}: {user.goal_score}
              </div>
            </>
          ) : (
            <p className="muted">{d.noAttempts}</p>
          )}
        </div>

        <div className="card">
          <h2>{d.newTest}</h2>
          <p className="muted">{d.practiceHint}</p>
          <p>
            <Link href="/new-test" className="btn">
              {d.startPractice}
            </Link>{" "}
            <Link href="/new-test?tab=mock" className="btn secondary">
              {d.startMock}
            </Link>
          </p>
        </div>
      </div>

      <div className="card">
        <h2>{d.progress}</h2>
        {stats.length === 0 ? (
          <p className="muted">{d.noAttempts}</p>
        ) : (
          stats.map((s) => {
            const pct = s.answered ? Math.round((s.correct / s.answered) * 100) : 0;
            return (
              <div key={s.subject} style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                  <span>{subjName(s.subject)}</span>
                  <span className="muted">
                    {pct}% · {s.correct}/{s.answered}
                  </span>
                </div>
                <div className="progressbar">
                  <div style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })
        )}
      </div>

      {weak.length > 0 && (
        <div className="card">
          <h2>{d.weakTopics}</h2>
          <table className="list">
            <thead>
              <tr>
                <th>{d.topic}</th>
                <th>{d.subject}</th>
                <th>{d.accuracy}</th>
              </tr>
            </thead>
            <tbody>
              {weak.map((w) => (
                <tr key={w.subject + w.topic}>
                  <td>{w.topic}</td>
                  <td className="muted">{subjName(w.subject)}</td>
                  <td>
                    <span className={`badge ${w.correct / w.answered < 0.5 ? "bad" : "neutral"}`}>
                      {Math.round((w.correct / w.answered) * 100)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card">
        <h2>{d.recentAttempts}</h2>
        {recent.length === 0 ? (
          <p className="muted">{d.noAttempts}</p>
        ) : (
          <table className="list">
            <thead>
              <tr>
                <th>{d.date}</th>
                <th>{d.subject}</th>
                <th>{d.result}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {recent.map((a) => (
                <tr key={a.id}>
                  <td className="muted">{a.created_at.slice(0, 16)}</td>
                  <td>{subjName(a.subject)}</td>
                  <td>
                    <span className={`badge ${a.correct_count / a.total >= 0.7 ? "ok" : "neutral"}`}>
                      {a.correct_count}/{a.total}
                    </span>
                  </td>
                  <td>
                    <Link href={`/results/${a.id}`}>{d.open}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
