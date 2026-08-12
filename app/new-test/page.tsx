import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { currentLang, t } from "@/lib/i18n";
import { db } from "@/lib/db";
import NewTestForm from "@/components/NewTestForm";

export const dynamic = "force-dynamic";

export default async function NewTestPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const lang = await currentLang();
  const d = t(lang);

  const subjects = db()
    .prepare("SELECT id, name_ru, name_kk, type FROM subjects")
    .all() as { id: string; name_ru: string; name_kk: string; type: string }[];
  const topicCol = lang === "kk" ? "topic_kk" : "topic_ru";
  const topics = db()
    .prepare(`SELECT DISTINCT subject, topic_ru, ${topicCol} AS label FROM questions`)
    .all() as { subject: string; topic_ru: string; label: string }[];

  return (
    <NewTestForm
      lang={lang}
      labels={{
        practice: d.startPractice,
        mock: d.startMock,
        subject: d.subject,
        start: d.start,
        chooseProfile: d.chooseProfile,
        mockHint: d.mockHint,
        practiceHint: d.practiceHint,
        topic: d.topic,
        all: d.all,
      }}
      subjects={subjects.map((s) => ({
        id: s.id,
        name: lang === "kk" ? s.name_kk : s.name_ru,
        type: s.type,
      }))}
      topics={topics}
    />
  );
}
