import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { currentLang, t } from "@/lib/i18n";

export default async function LoginPage() {
  const lang = await currentLang();
  const d = t(lang);
  return (
    <div className="auth-wrap card">
      <h2>{d.login}</h2>
      <AuthForm mode="login" labels={{ email: d.email, password: d.password, name: d.name, submit: d.login }} />
      <p className="muted">
        <Link href="/register">{d.register}</Link>
      </p>
    </div>
  );
}
