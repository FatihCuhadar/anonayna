"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, loadOwnerToken, track, type ApiError } from "@/lib/client";
import type { PublicTest } from "@/lib/service";
import { NOTE_MAX_LENGTH } from "@/lib/config";
import { RatingScale } from "./RatingScale";

export function FriendForm({ test }: { test: PublicTest }) {
  const [ratings, setRatings] = useState<(number | null)[]>([null, null, null]);
  const [guess, setGuess] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [age, setAge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<{ noteAccepted: boolean } | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    const owner = Boolean(loadOwnerToken(test.slug));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsOwner(owner);
    if (!owner) track("friend_open", { slug: test.slug });
  }, [test.slug]);

  const ready = ratings.every((r) => r !== null) && guess && age;

  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ noteAccepted: boolean }>(`/api/tests/${test.slug}/responses`, {
        method: "POST",
        json: { ratings, archetypeGuess: guess, note, ageConfirmed: age },
      });
      setDone(res);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  };

  const report = async () => {
    const reason = prompt("Bu linki neden bildiriyorsun? (taciz, nefret, kişisel bilgi, diğer)");
    if (reason === null) return;
    try {
      await api(`/api/tests/${test.slug}/report`, { method: "POST", json: { reason } });
      setReported(true);
    } catch {
      setReported(true);
    }
  };

  if (done) {
    return (
      <div data-testid="friend-done">
        <h1>Teşekkürler! 🎭</h1>
        <div className="success">
          Yanıtın anonim olarak iletildi.{done.noteAccepted ? " Notun da kontrolden geçti ve iletildi." : ""}
        </div>
        <p className="muted">
          Kim yazdığını kimse göremez, testin sahibi de. Şimdi sıra sende: arkadaşların seni nasıl görüyor?
        </p>
        <Link className="btn" href="/">
          Kendi testimi çöz
        </Link>
      </div>
    );
  }

  return (
    <div>
      {isOwner && (
        <div className="success small">
          Bu senin linkin. <Link href={`/sonuc/${test.slug}`}>Sonuç paneline git →</Link>
        </div>
      )}
      <div className="muted small">{test.themeTitle}</div>
      <p style={{ margin: "6px 0 0" }}>Arkadaşın kendini şöyle görüyor:</p>
      <div className="hero-name">{test.archetypeName}</div>
      <p className="muted">{test.tagline}</p>
      {test.comparisonHeadline && <div className="card small">🔓 {test.comparisonHeadline}</div>}

      {test.frozen ? (
        <div className="error">Bu link sahibi tarafından donduruldu. Yeni yanıt alınmıyor.</div>
      ) : (
        <>
          <div className="card">
            <h2>Sence bu iddialar ne kadar doğru?</h2>
            {test.claims.map((claim, i) => (
              <div key={claim} style={{ margin: "16px 0" }} data-claim={i}>
                <div>“{claim}”</div>
                <RatingScale
                  name={`Puan: ${claim}`}
                  value={ratings[i]}
                  onChange={(v) => setRatings((r) => r.map((x, j) => (j === i ? v : x)))}
                />
              </div>
            ))}
          </div>

          <div className="card">
            <h2>Sence o aslında hangisi?</h2>
            {test.options.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`option ${guess === o.id ? "selected" : ""}`}
                onClick={() => setGuess(o.id)}
                data-guess={o.id}
              >
                {o.emoji ? `${o.emoji} ${o.name}` : o.name}
              </button>
            ))}
          </div>

          <div className="card">
            <h2>Gizli not (isteğe bağlı)</h2>
            <textarea
              value={note}
              maxLength={NOTE_MAX_LENGTH}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tek satır, dürüst ama nazik…"
              aria-label="Gizli not"
              name="note"
            />
            <div className="small muted" style={{ display: "flex", justifyContent: "space-between" }}>
              <span>İsim, numara, hesap, adres ve hakaret içeren notlar yayınlanmaz.</span>
              <span>
                {[...note].length}/{NOTE_MAX_LENGTH}
              </span>
            </div>
          </div>

          <label className="check">
            <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} name="age18" />
            <span>
              18 yaşından büyüğüm. Yanıtım anonimdir; <Link href="/kvkk">KVKK metnini</Link> okudum.
            </span>
          </label>

          {error && (
            <div className="error" data-testid="friend-error">
              {error.message}
            </div>
          )}
          <button className="btn" type="button" disabled={!ready || busy} onClick={submit}>
            {busy ? "Gönderiliyor…" : "Anonim gönder"}
          </button>
        </>
      )}

      <p className="small muted" style={{ marginTop: 18, textAlign: "center" }}>
        {reported ? (
          "Bildirimin alındı. Teşekkürler."
        ) : (
          <button className="linkbtn" type="button" onClick={report}>
            Bu linki bildir
          </button>
        )}
      </p>
    </div>
  );
}
