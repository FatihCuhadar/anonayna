import type { Metadata } from "next";
export const metadata: Metadata = { title: "Kullanım Koşulları — AnonAyna" };

export default function Kosullar() {
  return (
    <article>
      <span className="badge warn">TASLAK · hukukçu onayı gerekli</span>
      <h1>Kullanım Koşulları</h1>
      <ul>
        <li>AnonAyna yalnızca 18 yaşından büyükler içindir.</li>
        <li>Notlarda hakaret, küfür, tehdit, kişisel bilgi (isim, telefon, e-posta, adres, okul, hesap) ve ifşa yasaktır. Bu tür notlar otomatik olarak reddedilir.</li>
        <li>Sahte veya otomatik (bot) mesaj üretmiyoruz. Gördüğün her not gerçek bir kişiden gelir.</li>
        <li>Kimin yazdığını hiçbir koşulda göstermiyor, ipucu vermiyor ve satmıyoruz.</li>
        <li>Test sahibi notları silebilir, bildirebilir ve linkini dondurabilir. Çok bildirim alan linkler otomatik dondurulur.</li>
        <li>Tüm içerik 30 gün sonra silinir.</li>
        <li>Hukuka aykırı içerik için <a href="/sikayet">şikayet formunu</a> kullanabilirsin.</li>
      </ul>
    </article>
  );
}
