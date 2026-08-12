import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { currentUser } from "@/lib/auth";
import { currentLang, t } from "@/lib/i18n";
import LangSwitch from "@/components/LangSwitch";
import LogoutButton from "@/components/LogoutButton";

export const metadata: Metadata = {
  title: "ЕНТ AI — онлайн подготовка к ЕНТ",
  description: "ИИ-платформа для подготовки к ЕНТ: тесты, прогресс, разбор ошибок",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const lang = await currentLang();
  const d = t(lang);
  return (
    <html lang={lang}>
      <body>
        <header className="site">
          <Link href={user ? "/dashboard" : "/"} className="brand">
            {d.appName}
          </Link>
          <nav>
            <LangSwitch lang={lang} />
            {user ? (
              <>
                <Link href="/dashboard">{d.dashboard}</Link>
                <Link href="/new-test">{d.newTest}</Link>
                <LogoutButton label={d.logout} />
              </>
            ) : (
              <>
                <Link href="/login">{d.login}</Link>
                <Link href="/register" className="btn small">
                  {d.register}
                </Link>
              </>
            )}
          </nav>
        </header>
        <div className="container">{children}</div>
      </body>
    </html>
  );
}
