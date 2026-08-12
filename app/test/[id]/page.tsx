import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { currentLang, t } from "@/lib/i18n";
import TestRunner from "@/components/TestRunner";

export const dynamic = "force-dynamic";

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const lang = await currentLang();
  const d = t(lang);
  return (
    <TestRunner
      id={Number(id)}
      labels={{ finish: d.finish, next: d.next, prev: d.prev, timeLeft: d.timeLeft }}
    />
  );
}
