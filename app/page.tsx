import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { currentLang } from "@/lib/i18n";

export default async function Home() {
  const user = await currentUser();
  if (user) redirect("/dashboard");
  const lang = await currentLang();
  return (
    <div className="auth-wrap" style={{ textAlign: "center", maxWidth: 560 }}>
      <h1 style={{ fontSize: 34 }}>
        {lang === "kk" ? "ҰБТ-ға AI-мен дайындал" : "Готовься к ЕНТ вместе с ИИ"}
      </h1>
      <p className="muted" style={{ fontSize: 16 }}>
        {lang === "kk"
          ? "Жеке кабинет, ҰБТ форматындағы тесттер, прогресс графиктері және әр қатеге AI түсіндірмесі."
          : "Личный кабинет, тесты в формате ЕНТ, графики прогресса и ИИ-разбор каждой ошибки."}
      </p>
      <p>
        <Link href="/register" className="btn">
          {lang === "kk" ? "Тегін бастау" : "Начать бесплатно"}
        </Link>
      </p>
      <p>
        <Link href="/login">{lang === "kk" ? "Менде аккаунт бар" : "У меня уже есть аккаунт"}</Link>
      </p>
    </div>
  );
}
