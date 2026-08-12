"use client";
import { useRouter } from "next/navigation";

export default function LangSwitch({ lang }: { lang: "ru" | "kk" }) {
  const router = useRouter();
  async function setLang(next: "ru" | "kk") {
    await fetch("/api/lang", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: next }),
    });
    router.refresh();
  }
  return (
    <span>
      <button
        className="btn small"
        style={{ background: lang === "ru" ? "var(--accent)" : "transparent", color: lang === "ru" ? "#fff" : "var(--accent)", border: "1px solid var(--accent)", borderRadius: "8px 0 0 8px" }}
        onClick={() => setLang("ru")}
      >
        Рус
      </button>
      <button
        className="btn small"
        style={{ background: lang === "kk" ? "var(--accent)" : "transparent", color: lang === "kk" ? "#fff" : "var(--accent)", border: "1px solid var(--accent)", borderLeft: "none", borderRadius: "0 8px 8px 0" }}
        onClick={() => setLang("kk")}
      >
        Қаз
      </button>
    </span>
  );
}
