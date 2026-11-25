import type { Metadata } from "next";
export const metadata: Metadata = { title: "KVKK Aydınlatma Metni — AnonAyna" };

export default function Kvkk() {
  return (
    <article>
      <span className="badge warn">TASLAK · hukukçu onayı gerekli</span>
      <h1>KVKK Aydınlatma Metni</h1>
      <p className="muted small">
        Bu metin 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında hazırlanmış bir taslaktır. Veri sorumlusu
        bilgileri ve iletişim adresi yayından önce tamamlanacaktır.
      </p>
      <h2>Veri sorumlusu</h2>
      <p>[Veri sorumlusu adı / unvanı ve iletişim adresi — Fatih tarafından doldurulacak]</p>
      <h2>Hangi verileri işliyoruz?</h2>
      <ul>
        <li>Test cevapların, sonucun ve kendine verdiğin puanlar.</li>
        <li>Arkadaşlarının verdiği anonim puanlar, tahminler ve moderasyondan geçen notlar.</li>
        <li>Sahipliği doğrulamak için cihazında tutulan rastgele bir anahtar (sunucuda yalnızca hash&apos;i saklanır).</li>
        <li>Kötüye kullanımı önlemek için IP adresi ve cihaz çerezinin tek yönlü, tuzlu hash&apos;i. Ham IP saklanmaz.</li>
        <li>Anonim kullanım sayıları (test başlatma, tamamlama, link kopyalama, yanıt).</li>
        <li>Şikayet formu gönderirsen: e-posta adresin, şikayet edilen link ve açıklaman.</li>
      </ul>
      <p>Ad, telefon, konum veya kimlik bilgisi istemiyoruz. Notlarda bu bilgiler otomatik olarak reddedilir.</p>
      <h2>Amaç ve hukuki sebep</h2>
      <p>
        Hizmetin sunulması (KVKK m.5/2-c), kötüye kullanımın ve hukuka aykırı içeriğin önlenmesi, 5651 sayılı Kanun
        kapsamındaki yükümlülükler (m.5/2-ç) ve meşru menfaat (m.5/2-f).
      </p>
      <h2>Saklama süresi</h2>
      <p>
        Testler, yanıtlar, notlar ve kullanım kayıtları 30 gün sonra otomatik silinir. Test sahibi istediği an
        &quot;Testi ve tüm notları sil&quot; ile hepsini silebilir. Şikayet kayıtları yasal süre boyunca ayrı tutulur.
      </p>
      <h2>Aktarım</h2>
      <p>
        Veriler barındırma ve altyapı hizmeti için Google Firebase (yurt dışı) sunucularında işlenebilir. Yurt dışı
        aktarım dayanağı yayından önce netleştirilecektir.
      </p>
      <h2>Haklarınız (KVKK m.11)</h2>
      <p>
        Verilerine erişme, düzeltme, silme ve itiraz haklarına sahipsin. Başvuru: [iletişim e-postası]. Anonim yapı
        nedeniyle arkadaş yanıtlarını bir kişiyle eşleştiremeyiz; bu, tasarım gereğidir.
      </p>
      <h2>Yaş sınırı</h2>
      <p>Hizmet yalnızca 18 yaşından büyükler içindir.</p>
    </article>
  );
}
