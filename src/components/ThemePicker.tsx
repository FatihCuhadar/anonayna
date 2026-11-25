"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { isAgeConfirmed, myTests, setAgeConfirmed } from "@/lib/client";

interface ThemeSummary {
  id: string;
  title: string;
  description: string;
  placeholder: boolean;
}

export function ThemePicker({ themes, initial }: { themes: ThemeSummary[]; initial?: string }) {
  const router = useRouter();
  const [selected, setSelected] = useState(initial && themes.some((t) => t.id === initial) ? initial : "");
  const [age, setAge] = useState(false);
  const [mine, setMine] = useState<string[]>([]);

  useEffect(() => {
    // localStorage/sessionStorage yalnızca tarayıcıda okunabilir.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAge(isAgeConfirmed());
    setMine(myTests());
  }, []);

  const start = () => {
    if (!selected || !age) return;
    setAgeConfirmed();
    router.push(`/test/${selected}`);
  };

  return (
    <div>
      <h1>Kendini nasıl görüyorsun? Arkadaşların seni nasıl görüyor?</h1>
      <p className="muted">
        8 soruluk testi çöz, sonucunu paylaş. Arkadaşların hesap açmadan seni anonim puanlasın. En az 2 kişi yanıtlayınca
        kör noktan açılır.
      </p>

      <h2 style={{ marginTop: 22 }}>Bir tema seç</h2>
      {themes.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`option ${selected === t.id ? "selected" : ""}`}
          onClick={() => setSelected(t.id)}
          aria-pressed={selected === t.id}
          data-theme={t.id}
        >
          <strong>{t.title}</strong>
          {t.placeholder && (
            <span className="badge" style={{ marginLeft: 8 }}>
              Örnek içerik
            </span>
          )}
          <div className="muted small" style={{ marginTop: 4 }}>
            {t.description}
          </div>
        </button>
      ))}

      <label className="check">
        <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} name="age18" />
        <span>
          18 yaşından büyüğüm. <Link href="/kosullar">Kullanım koşullarını</Link> ve{" "}
          <Link href="/kvkk">KVKK aydınlatma metnini</Link> okudum.
        </span>
      </label>

      <button className="btn" type="button" disabled={!selected || !age} onClick={start}>
        Teste başla (90 sn)
      </button>

      {mine.length > 0 && (
        <div className="card">
          <h2>Testlerin</h2>
          {mine.map((slug) => (
            <div key={slug}>
              <Link href={`/sonuc/${slug}`}>Sonuç paneli: {slug}</Link>
            </div>
          ))}
        </div>
      )}

      <p className="small muted" style={{ marginTop: 18 }}>
        Kayıt yok. Telefon, konum ya da gerçek isim istemiyoruz. Kim yazdı bilgisi kimseye gösterilmez ve satılmaz.
      </p>
    </div>
  );
}
