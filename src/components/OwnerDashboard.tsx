"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, forgetOwnerToken, loadOwnerToken, shareUrl, track, type ApiError } from "@/lib/client";
import type { OwnerPayload } from "@/lib/service";

function Bar({ who, value, kind }: { who: string; value: number; kind: "self" | "friends" }) {
  return (
    <div className="bar">
      <span className="who">{who}</span>
      <div className="track">
        <div className={`fill ${kind}`} style={{ width: `${(value / 5) * 100}%` }} />
      </div>
      <span className="val">{value}</span>
    </div>
  );
}

export function OwnerDashboard({ slug }: { slug: string }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [data, setData] = useState<OwnerPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [compareImg, setCompareImg] = useState<string | null>(null);

  const load = useCallback(async (t: string) => {
    try {
      setData(await api<OwnerPayload>(`/api/tests/${slug}/owner`, { token: t, cache: "no-store" }));
      setError(null);
    } catch (e) {
      setError((e as ApiError).message);
    }
  }, [slug]);

  useEffect(() => {
    const t = loadOwnerToken(slug);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(t);
    if (!t) return;
    load(t);
    const id = setInterval(() => load(t), 15000);
    return () => clearInterval(id);
  }, [slug, load]);

  const unlocked = data && !data.view.locked;
  useEffect(() => {
    if (!unlocked || !token) return;
    let url: string | null = null;
    fetch(`/api/og/${slug}?kind=compare&format=x&v=${data!.view.responseCount}`, { headers: { "x-owner-token": token } })
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (b) {
          url = URL.createObjectURL(b);
          setCompareImg(url);
        }
      });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [unlocked, token, slug, data]);

  if (token === undefined) return <p className="muted">Yükleniyor…</p>;
  if (!token) {
    return (
      <div className="card">
        <h1>Bu sonuç bu cihazda kayıtlı değil</h1>
        <p className="muted">
          Sonuç paneli yalnızca testi çözdüğün tarayıcıda açılır. Cihaz kurtarma (e-posta bağlantısı) sonraki sürümde
          gelecek.
        </p>
        <Link className="btn" href={`/t/${slug}`}>
          Arkadaş sayfasına git
        </Link>
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="card">
        <div className="error">{error}</div>
        <Link className="btn secondary" href="/">
          Ana sayfa
        </Link>
      </div>
    );
  }
  if (!data) return <p className="muted">Yükleniyor…</p>;

  const link = shareUrl(slug);
  const text = `Ben kendimi "${data.test.archetypeName}" olarak görüyorum. Sence doğru mu? Anonim puanla:`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setInfo("Link kopyalandı. Story'ne ya da DM'e yapıştır.");
    } catch {
      setInfo(link);
    }
    track("link_copy", { slug });
  };
  const nativeShare = async () => {
    track("link_copy", { slug });
    if (navigator.share) await navigator.share({ title: "AnonAyna", text, url: link }).catch(() => {});
    else copy();
  };

  const action = async (fn: () => Promise<unknown>, okMsg: string) => {
    try {
      await fn();
      setInfo(okMsg);
      await load(token);
    } catch (e) {
      setInfo((e as ApiError).message);
    }
  };

  const noteAction = (id: string, act: "delete" | "report") =>
    action(
      () => api(`/api/tests/${slug}/responses/${id}`, { method: "POST", token, json: { action: act } }),
      act === "delete" ? "Not silindi." : "Not bildirildi ve gizlendi. İnceleyeceğiz.",
    );

  const setFrozen = (frozen: boolean) =>
    action(
      () => api(`/api/tests/${slug}/settings`, { method: "POST", token, json: { frozen } }),
      frozen ? "Link donduruldu. Yeni yanıt alınmayacak." : "Link yeniden açıldı.",
    );

  const shareCompare = () =>
    action(
      () => api(`/api/tests/${slug}/settings`, { method: "POST", token, json: { compareShared: true } }),
      "Karşılaştırma kartı artık linkinde görünüyor. Story görselini indirip paylaşabilirsin.",
    );

  const downloadCompare = async (format: "story" | "x") => {
    const r = await fetch(`/api/og/${slug}?kind=compare&format=${format}`, { headers: { "x-owner-token": token } });
    if (!r.ok) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await r.blob());
    a.download = `anonayna-karsilastirma-${format}.png`;
    a.click();
  };

  const remove = async () => {
    if (!confirm("Test, tüm yanıtlar ve notlar kalıcı olarak silinsin mi?")) return;
    try {
      await api(`/api/tests/${slug}`, { method: "DELETE", token });
      forgetOwnerToken(slug);
      router.push("/");
    } catch (e) {
      setInfo((e as ApiError).message);
    }
  };

  const buyReport = async () => {
    try {
      await api("/api/payments/shadow-report", { method: "POST", json: { slug } });
    } catch (e) {
      setInfo((e as ApiError).message);
    }
  };

  const v = data.view;
  const frozen = data.test.frozen;

  return (
    <div>
      <div className="muted small">{data.test.themeTitle}</div>
      <div className="hero-name" data-testid="archetype">{data.test.archetypeName}</div>
      <p style={{ marginTop: 4 }}>{data.test.tagline}</p>
      {data.test.placeholderContent && <span className="badge">Örnek içerik: metinler yer tutucu</span>}
      {frozen && <div className="error">Bu link donduruldu. Yeni yanıt alınmıyor.</div>}

      <div className="card">
        <h2>1. Linkini paylaş</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="card-img" src={`/api/og/${slug}?format=x`} alt="Paylaşım kartı (16:9)" />
        <div className="stack" style={{ marginTop: 12 }}>
          <button className="btn" type="button" onClick={copy} data-testid="copy-link">
            Linki kopyala
          </button>
          <div className="row">
            <a
              className="btn secondary"
              href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("link_copy", { slug })}
            >
              X&apos;te paylaş
            </a>
            <button className="btn secondary" type="button" onClick={nativeShare}>
              Paylaş…
            </button>
          </div>
          <div className="row">
            <a className="btn ghost" href={`/api/og/${slug}?format=story`} download="anonayna-story.png">
              Story görseli 9:16
            </a>
            <a className="btn ghost" href={`/api/og/${slug}?format=x`} download="anonayna-x.png">
              X görseli 16:9
            </a>
          </div>
          <div className="small muted" data-testid="share-link" style={{ wordBreak: "break-all" }}>
            {link}
          </div>
        </div>
        {info && <div className="success small">{info}</div>}
      </div>

      {v.locked ? (
        <div className="card locked" data-testid="locked">
          <div className="big">🔒</div>
          <h2>
            {v.responseCount}/{v.responseCount + v.needed} arkadaş yanıtladı
          </h2>
          <div className="progress" style={{ margin: "10px 0" }}>
            <div style={{ width: `${(v.responseCount / (v.responseCount + v.needed)) * 100}%` }} />
          </div>
          {v.notePreview ? (
            <p>
              İlk gizli not: <strong className="blur">“{v.notePreview}”</strong>
            </p>
          ) : (
            <p className="muted">Henüz not yok.</p>
          )}
          <p className="muted small">
            Tam döküm ve “Kendini Sanışın vs. Çevrenin Seni Gördüğü” grafiği için {v.needed} arkadaş daha yanıtlamalı.
          </p>
        </div>
      ) : (
        <>
          <div className="card bars" data-testid="blindspot">
            <h2>2. Kör nokta grafiği</h2>
            <p className="muted small">{v.responseCount} arkadaşın puanı ortalaması, 1–5.</p>
            {v.blindSpot.map((row) => (
              <div className="bar-row" key={row.claim}>
                <div className="bar-label">“{row.claim}”</div>
                <Bar who="Sen" value={row.self} kind="self" />
                <Bar who="Çevren" value={row.friends} kind="friends" />
                <div className="gap" style={{ color: Math.abs(row.gap) >= 1.5 ? "var(--accent-2)" : "var(--muted)" }}>
                  {row.gap === 0 ? "Tam isabet" : `Fark: ${row.gap > 0 ? "+" : ""}${row.gap}`}
                  {Math.abs(row.gap) >= 1.5 ? " · kör nokta!" : ""}
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <h2>Arkadaşların seni hangisi sanıyor?</h2>
            {v.archetypeVotes.map((a) => (
              <div className="bar" key={a.key}>
                <span style={{ width: 130 }}>{a.name}</span>
                <div className="track">
                  <div className="fill friends" style={{ width: `${(a.votes / v.responseCount) * 100}%` }} />
                </div>
                <span className="val">{a.votes}</span>
              </div>
            ))}
          </div>

          <div className="card" data-testid="notes">
            <h2>Gizli notlar ({v.notes.length})</h2>
            <p className="muted small">Sıra karıştırılır; kim yazdı bilgisi tutulmaz ve gösterilmez.</p>
            {v.notes.length === 0 && <p className="muted">Not bırakılmadı.</p>}
            {v.notes.map((n) => (
              <div className="note" key={n.id}>
                “{n.text}”
                <div className="actions">
                  <button className="linkbtn" type="button" onClick={() => noteAction(n.id, "delete")}>
                    Sil
                  </button>
                  <button className="linkbtn" type="button" onClick={() => noteAction(n.id, "report")}>
                    Bildir
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="card" data-testid="compare">
            <h2>3. Karşılaştırma kartı</h2>
            <p>
              <strong>{v.comparison.headline}</strong>
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {compareImg && <img className="card-img" src={compareImg} alt="Karşılaştırma kartı" />}
            <div className="stack" style={{ marginTop: 12 }}>
              {!data.test.compareShared ? (
                <button className="btn" type="button" onClick={shareCompare}>
                  Karşılaştırmayı linkimde göster
                </button>
              ) : (
                <div className="success small">Karşılaştırma linkinde herkese açık.</div>
              )}
              <div className="row">
                <button className="btn ghost" type="button" onClick={() => downloadCompare("story")}>
                  Story 9:16 indir
                </button>
                <button className="btn ghost" type="button" onClick={() => downloadCompare("x")}>
                  X 16:9 indir
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="card">
        <h2>Gölge Analiz Raporu</h2>
        <p className="muted small">
          Yapay zekâ, gelen puan ve notları senin için yorumlar. Kim yazdı bilgisi hiçbir pakette yoktur.
        </p>
        <button className="btn secondary" type="button" onClick={buyReport}>
          Yakında · 49–79 TL
        </button>
      </div>

      <div className="card">
        <h2>Güvenlik ve veri</h2>
        <div className="stack">
          <button className="btn ghost" type="button" onClick={() => setFrozen(!frozen)} data-testid="freeze">
            {frozen ? "Linki yeniden aç" : "Linki dondur (yeni yanıt alma)"}
          </button>
          <button className="btn danger" type="button" onClick={remove}>
            Testi ve tüm notları sil
          </button>
        </div>
        <p className="small muted">
          Veriler {new Date(data.expiresAt).toLocaleDateString("tr-TR")} tarihinde otomatik silinir.
        </p>
      </div>
    </div>
  );
}
