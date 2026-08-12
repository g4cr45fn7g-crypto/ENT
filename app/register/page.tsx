import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { currentLang, t } from "@/lib/i18n";

export default async function RegisterPage() {
  const lang = await currentLang();
  const d = t(lang);
  return (
    <div className="auth-wrap card">
      <h2>{d.register}</h2>
      <AuthForm mode="register" labels={{ email: d.email, password: d.password, name: d.name, submit: d.register }} />
      <p className="muted">
        <Link href="/login">{d.login}</Link>
      </p>
    </div>
  );
}
