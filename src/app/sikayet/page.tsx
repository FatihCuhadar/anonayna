import type { Metadata } from "next";
import { ComplaintForm } from "@/components/ComplaintForm";
export const metadata: Metadata = { title: "Şikayet ve İçerik Kaldırma (5651) — AnonAyna" };

export default function Sikayet() {
  return (
    <article>
      <span className="badge warn">TASLAK · hukukçu onayı gerekli</span>
      <h1>Şikayet ve İçerik Kaldırma</h1>
      <p className="muted">
        5651 sayılı Kanun kapsamında, kişilik haklarını ihlal ettiğini düşündüğün içerik için bize başvurabilirsin.
        Başvurular en geç 24 saat içinde incelenir. Gerekli görülürse içerik kaldırılır ve link dondurulur.
      </p>
      <p className="small muted">
        Yer sağlayıcı bilgileri: [ad / unvan, adres, iletişim — yayından önce doldurulacak]
      </p>
      <div className="card">
        <ComplaintForm />
      </div>
    </article>
  );
}
