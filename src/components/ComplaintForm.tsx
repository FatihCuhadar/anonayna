"use client";
import { useState } from "react";
import { api, type ApiError } from "@/lib/client";

export function ComplaintForm() {
  const [form, setForm] = useState({ url: "", reason: "kişilik haklarının ihlali", detail: "", contactEmail: "" });
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const r = await api<{ id: string }>("/api/complaints", { method: "POST", json: form });
      setDone(r.id);
    } catch (err) {
      setError((err as ApiError).message);
    }
  };

  if (done) return <div className="success">Şikayetin alındı. Başvuru numaran: <strong>{done}</strong></div>;

  return (
    <form onSubmit={submit}>
      <label className="field" htmlFor="url">Şikayet edilen link</label>
      <input id="url" type="url" required value={form.url} onChange={set("url")} placeholder="https://…/t/…" />
      <label className="field" htmlFor="reason">Neden</label>
      <select id="reason" value={form.reason} onChange={set("reason")}>
        <option>kişilik haklarının ihlali</option>
        <option>taciz veya tehdit</option>
        <option>kişisel bilginin ifşası</option>
        <option>18 yaş altı kullanıcı</option>
        <option>diğer</option>
      </select>
      <label className="field" htmlFor="detail">Açıklama</label>
      <textarea id="detail" value={form.detail} onChange={set("detail")} maxLength={2000} />
      <label className="field" htmlFor="email">Size ulaşacağımız e-posta</label>
      <input id="email" type="email" required value={form.contactEmail} onChange={set("contactEmail")} />
      {error && <div className="error">{error}</div>}
      <button className="btn" type="submit" style={{ marginTop: 14 }}>Şikayeti gönder</button>
    </form>
  );
}
