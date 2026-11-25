"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Theme } from "@/lib/types";
import { computeArchetype } from "@/lib/scoring";
import { getArchetype } from "@/lib/themes";
import { api, isAgeConfirmed, saveOwnerToken, track, type ApiError } from "@/lib/client";
import { RatingScale } from "./RatingScale";

export function TestRunner({ theme }: { theme: Theme }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<number[]>([]);
  const [self, setSelf] = useState<(number | null)[]>([null, null, null]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAgeConfirmed()) {
      router.replace(`/?tema=${theme.id}`);
      return;
    }
    track("test_start", { themeId: theme.id });
  }, [router, theme.id]);

  const step = answers.length;
  const total = theme.questions.length;
  const done = step >= total;
  const archetype = useMemo(() => (done ? getArchetype(theme, computeArchetype(theme, answers)) : null), [done, theme, answers]);

  const choose = (i: number) => setAnswers((a) => [...a, i]);
  const back = () => setAnswers((a) => a.slice(0, -1));

  const submit = async () => {
    if (self.some((v) => v === null)) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ slug: string; ownerToken: string }>("/api/tests", {
        method: "POST",
        json: { themeId: theme.id, answers, selfRatings: self, ageConfirmed: isAgeConfirmed() },
      });
      saveOwnerToken(res.slug, res.ownerToken);
      router.push(`/sonuc/${res.slug}`);
    } catch (e) {
      setError((e as ApiError).message);
      setBusy(false);
    }
  };

  if (!done) {
    const q = theme.questions[step];
    return (
      <div>
        <div className="muted small">
          {theme.title} · Soru {step + 1}/{total}
        </div>
        <div className="progress" style={{ margin: "10px 0 18px" }}>
          <div style={{ width: `${(step / total) * 100}%` }} />
        </div>
        <h1 style={{ fontSize: 24 }}>{q.text}</h1>
        {q.choices.map((c, i) => (
          <button key={i} type="button" className="option" onClick={() => choose(i)} data-choice={i}>
            {c.text}
          </button>
        ))}
        {step > 0 && (
          <button type="button" className="linkbtn" onClick={back}>
            ← Önceki soru
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="progress" style={{ margin: "4px 0 18px" }}>
        <div style={{ width: "100%" }} />
      </div>
      <div className="muted">Sonucun hazır:</div>
      <div className="hero-name">{archetype!.name}</div>
      <p>{archetype!.description}</p>
      <div className="card">
        <h2>Son adım: kendine dürüst puan ver</h2>
        <p className="muted small">
          Arkadaşların da aynı üç iddiayı puanlayacak. Farkı kör nokta grafiğinde göreceksin.
        </p>
        {theme.claims.map((claim, i) => (
          <div key={claim.id} style={{ margin: "16px 0" }} data-claim={i}>
            <div>“{claim.text}”</div>
            <RatingScale
              name={`Kendi puanın: ${claim.text}`}
              value={self[i]}
              onChange={(v) => setSelf((s) => s.map((x, j) => (j === i ? v : x)))}
            />
          </div>
        ))}
      </div>
      {error && <div className="error">{error}</div>}
      <button className="btn" type="button" disabled={busy || self.some((v) => v === null)} onClick={submit}>
        {busy ? "Kartın hazırlanıyor…" : "Kartımı ve linkimi oluştur"}
      </button>
      <button type="button" className="linkbtn" style={{ marginTop: 12 }} onClick={back}>
        ← Son soruyu değiştir
      </button>
    </div>
  );
}
