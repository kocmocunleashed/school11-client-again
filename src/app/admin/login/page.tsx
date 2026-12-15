"use client";

import { SiteLink } from "@/components/site/site-link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AnniversaryMark, schoolBrandName } from "@/components/site/school-brand";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password")).trim();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.ok) router.replace("/admin");
      else if (response.status === 401) setError("Нууц үг буруу байна.");
      else if (response.status === 429) setError("Хэт олон оролдлого хийсэн байна. Түр хүлээгээд дахин оролдоно уу.");
      else setError("Нэвтэрч чадсангүй. Дахин оролдоно уу.");
    } catch {
      setError("Сүлжээгээ шалгаад дахин оролдоно уу.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="admin-login flex min-h-svh items-center justify-center bg-school-soft p-5">
      <form className="login-card" onSubmit={submit}>
        <SiteLink href="/" className="login-home" aria-label={`${schoolBrandName} — Нүүр хуудас`}>
          <AnniversaryMark eager />
        </SiteLink>
        <h1>Удирдлагын систем</h1>
        <label htmlFor="admin-password">Нууц үг</label>
        <input id="admin-password" type="password" name="password" autoComplete="current-password" required autoFocus />
        {error && <p role="alert">{error}</p>}
        <button disabled={saving}>{saving ? "Шалгаж байна…" : "Нэвтрэх"}</button>
      </form>
    </main>
  );
}
