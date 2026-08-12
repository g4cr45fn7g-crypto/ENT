"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthForm({
  mode,
  labels,
}: {
  mode: "login" | "register";
  labels: { email: string; password: string; name: string; submit: string };
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const body: Record<string, string> = {
      email: String(fd.get("email") || ""),
      password: String(fd.get("password") || ""),
    };
    if (mode === "register") body.name = String(fd.get("name") || "");
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Error");
    }
  }

  return (
    <form onSubmit={onSubmit}>
      {mode === "register" && (
        <>
          <label>{labels.name}</label>
          <input type="text" name="name" required minLength={2} />
        </>
      )}
      <label>{labels.email}</label>
      <input type="email" name="email" required />
      <label>{labels.password}</label>
      <input type="password" name="password" required minLength={6} />
      {error && <div className="error">{error}</div>}
      <p>
        <button className="btn" disabled={loading} style={{ width: "100%" }}>
          {labels.submit}
        </button>
      </p>
    </form>
  );
}
