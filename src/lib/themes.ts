import type { Archetype, ArchetypeKey, Question, Theme } from "./types";

/*
 * YER TUTUCU İÇERİK
 * Aşağıdaki 3 tema, soru ve arketip metinleri akışı çalıştırmak için yazılmış örneklerdir.
 * Yayından önce Fatih'in onayladığı, SBTI kalitesinde keskin ve mizahi metinlerle değiştirilmelidir.
 * Her soruda 4 seçenek vardır; her seçenek bir arketipe (a/b/c/d) puan verir.
 */

type Q = [string, [string, ArchetypeKey][]];

function q([text, choices]: Q): Question {
  return { text, choices: choices.map(([t, archetype]) => ({ text: t, archetype })) };
}

const askKiskanclik: Theme = {
  id: "ask-kiskanclik",
  title: "Aşk & Kıskançlık Masken",
  description: "İlişkide hangi maskeyi takıyorsun? 8 soruda öğren, sonra arkadaşların söylesin.",
  placeholder: true,
  archetypes: [
    {
      key: "a",
      name: "Sakin Dedektif",
      tagline: "Hiçbir şey sormaz, her şeyi bilir.",
      claims: ["Asla kıskanmam, sadece gözlem yaparım.", "Mesajı görüldüde bırakılınca umursamam.", "Eski sevgilileri hiç stalklamam."],
    },
    {
      key: "b",
      name: "Romantik Alarm",
      tagline: "Kalbi hızlı, bildirimleri açık.",
      claims: ["İlk adımı hep ben atarım.", "Küçük jestlere bayılırım.", "Kavgadan sonra ilk ben barışırım."],
    },
    {
      key: "c",
      name: "Buzdan Kale",
      tagline: "Duygular var ama şifreli.",
      claims: ["Duygularımı kolay göstermem.", "Bağlanmadan önce uzun süre test ederim.", "Tartışmada hep mantıklı tarafım."],
    },
    {
      key: "d",
      name: "Drama Yönetmeni",
      tagline: "Her ilişki bir dizi, sen başroldesin.",
      claims: ["Hayatım dizi gibi, ama ben sakinim.", "Arkadaşlarıma her şeyi anlatırım.", "Kıskançlığım tatlı, abartı değil."],
    },
  ],
  questions: [
    q(["Partnerin 3 saattir çevrimiçi ama sana yazmadı. İlk tepkin?", [["Sorun yok, ben de meşgulüm.", "c"], ["Son görülmesine bakıp senaryo kurarım.", "d"], ["Ben yazarım, belki bekliyordur.", "b"], ["Kimle konuştuğunu zaten anlarım.", "a"]]]),
    q(["Sevgilinin eski sevgilisi gönderisini beğendi.", [["Ekran görüntüsü alıp gruba atarım.", "d"], ["Bir şey demem, not alırım.", "a"], ["Takılmam, geçmiş geçmiştir.", "c"], ["Ona sarılıp gönderiyi unuturum.", "b"]]]),
    q(["İlk buluşmada hangisi seni anlatır?", [["Planı ben yaparım, sürpriz de olur.", "b"], ["Karşımdakini sessizce analiz ederim.", "a"], ["Çok konuşmam, mesafeyi korurum.", "c"], ["Buluşma sonrası grupta canlı yayın.", "d"]]]),
    q(["Kavga sonrası ne yaparsın?", [["Uzun bir mesaj yazarım.", "b"], ["Soğuk ve kısa cevaplar veririm.", "c"], ["Kimin haklı olduğunu kanıtlarım.", "a"], ["Story atıp ima ederim.", "d"]]]),
    q(["Sevgilinin telefonu masada titredi.", [["Bakmam, güvenirim.", "c"], ["Ekrana tesadüfen göz atarım.", "a"], ["'Kim o?' diye gülerek sorarım.", "b"], ["İçimden üç farklı senaryo yazarım.", "d"]]]),
    q(["Yıldönümü için ideal sürpriz?", [["Elle yazılmış mektup.", "b"], ["Sade bir akşam yemeği yeter.", "c"], ["Herkesin konuşacağı bir parti.", "d"], ["Onun ağzından kaçırdığı dileği gerçekleştirmek.", "a"]]]),
    q(["Arkadaşların ilişkin hakkında ne der?", [["'Çok tatlısınız ya.'", "b"], ["'Sen hiç anlatmıyorsun ki.'", "c"], ["'Yine mi bir olay oldu?'", "d"], ["'Her şeyi önceden biliyordun zaten.'", "a"]]]),
    q(["Ayrılık mesajını nasıl atarsın?", [["Yüz yüze, net ve kısa.", "c"], ["Ağlayarak, uzun uzun.", "b"], ["Önce kanıtları toplarım.", "a"], ["Önce sahneyi hazırlarım, sonra final.", "d"]]]),
  ],
};

const arkadasRolu: Theme = {
  id: "arkadas-rolu",
  title: "Arkadaş Grubundaki Rolün",
  description: "Grupta sen kimsin? Planlayıcı mı, kaos mu, sırdaş mı?",
  placeholder: true,
  archetypes: [
    { key: "a", name: "Grup Annesi", tagline: "Herkes eve vardı mı diye sorar.", claims: ["Grupta en sorumlu kişi benim.", "Herkesin derdini dinlerim.", "Planlar bende olmadan yürümez."] },
    { key: "b", name: "Kaos Motoru", tagline: "Plan yok, macera var.", claims: ["En komik kişi benim.", "En çılgın fikirler benden çıkar.", "Sıkıcı bir buluşma bana göre değil."] },
    { key: "c", name: "Sessiz Sırdaş", tagline: "Az konuşur, çok bilir.", claims: ["Sırları en iyi ben saklarım.", "Grupta az konuşurum ama dinlerim.", "Tartışmalarda tarafsız kalırım."] },
    { key: "d", name: "Grup Avukatı", tagline: "Her tartışmada son sözü söyler.", claims: ["Tartışmaları hep ben kazanırım.", "Haksızlığa dayanamam.", "Grupta en mantıklı kişi benim."] },
  ],
  questions: [
    q(["Grup buluşması iptal oldu. Sen?", [["Hemen yeni plan kurarım.", "a"], ["Sevinirim, evde kalırım.", "c"], ["Yeni bir kaos planı öneririm.", "b"], ["İptal edene sebebini sorarım.", "d"]]]),
    q(["Grup sohbetinde en çok ne atarsın?", [["Meme ve sesli mesaj.", "b"], ["Hatırlatma ve konum.", "a"], ["Uzun bir fikir mesajı.", "d"], ["Genelde sadece okurum.", "c"]]]),
    q(["İki arkadaşın kavga etti.", [["Arabulucu olurum.", "a"], ["Kimin haklı olduğunu söylerim.", "d"], ["İkisini de ayrı ayrı dinlerim.", "c"], ["Durumu şakaya vururum.", "b"]]]),
    q(["Tatil planında görevin?", [["Bütçe ve rezervasyon.", "a"], ["Gece programı.", "b"], ["Herkesin fikrini toplamak.", "c"], ["Pazarlık ve itirazlar.", "d"]]]),
    q(["Bir sır duydun.", [["Kimseye söylemem.", "c"], ["Sahibini korumak için uyarırım.", "a"], ["Doğru mu diye araştırırım.", "d"], ["Ağzımdan kaçırma riskim var.", "b"]]]),
    q(["Doğum günü sürprizi?", [["Organizasyon bende.", "a"], ["Sürprizi yanlışlıkla ben bozarım.", "b"], ["Hediyeyi en iyi ben seçerim.", "c"], ["Bütçe tartışmasını ben yönetirim.", "d"]]]),
    q(["Grup fotoğrafında sen?", [["Çeken kişiyim.", "a"], ["Komik pozdayım.", "b"], ["Kenardayım.", "c"], ["Tekrar çektiren kişiyim.", "d"]]]),
    q(["Arkadaşların seni hangi durumda arar?", [["Bir şey ters gidince.", "a"], ["Sıkıldıklarında.", "b"], ["Dertleşmek istediklerinde.", "c"], ["Biriyle tartışmaları gerektiğinde.", "d"]]]),
  ],
};

const krizAni: Theme = {
  id: "kriz-ani",
  title: "Kriz Anı Testi",
  description: "İşler ters gidince hangi moda geçiyorsun?",
  placeholder: true,
  archetypes: [
    { key: "a", name: "Soğukkanlı Pilot", tagline: "Uçak düşerken bile anons yapar.", claims: ["Panik anında en sakin kişi benim.", "Kriz anında hızlı karar veririm.", "Stresimi kimse fark etmez."] },
    { key: "b", name: "Panik Butonu", tagline: "Önce çığlık, sonra çözüm.", claims: ["Panik yapsam da sonunda çözerim.", "Krizi herkese anında haber veririm.", "Duygularımı saklayamam."] },
    { key: "c", name: "Erteleme Ustası", tagline: "Kriz yarın da olur.", claims: ["Son dakikada mucize yaratırım.", "Sorunları büyütmem.", "Erteleyerek strese girmem."] },
    { key: "d", name: "Kontrol Manyağı", tagline: "B planının C planı var.", claims: ["Her duruma yedek planım vardır.", "İşi başkasına bırakamam.", "Hata yapmaktan nefret ederim."] },
  ],
  questions: [
    q(["Sunuma 10 dakika var, dosya açılmıyor.", [["Derin nefes, ezbere anlatırım.", "a"], ["Herkese mesaj atıp yardım isterim.", "b"], ["Belki ertelenir diye beklerim.", "c"], ["Zaten 3 yedeğim var.", "d"]]]),
    q(["Uçağı kaçırdın.", [["Hemen alternatif bilet bakarım.", "a"], ["Ağlarım, sonra bakarım.", "b"], ["Şehirde bir gün daha, ne güzel.", "c"], ["Bu nasıl olur, rotayı kontrol etmiştim!", "d"]]]),
    q(["Telefonun suya düştü.", [["Pirinç, sakinlik, bekleme.", "a"], ["Herkese sesli şikayet.", "b"], ["Yarın düşünürüm.", "c"], ["Bulut yedeğim zaten var.", "d"]]]),
    q(["Ev arkadaşın faturayı ödememiş.", [["Konuşur, çözeriz.", "a"], ["Gruba bağırarak yazarım.", "b"], ["Son günü bekleyip bakarım.", "c"], ["Tablo ve hatırlatma kurarım.", "d"]]]),
    q(["Sınav yarın, konu çok.", [["Önceliklendirip çalışırım.", "a"], ["Panikle her şeye birden bakarım.", "b"], ["Gece 3'te başlarım.", "c"], ["Zaten iki hafta önce bitirdim.", "d"]]]),
    q(["Arkadaşın kriz geçiriyor.", [["Sakinleştirir, adım adım ilerletirim.", "a"], ["Onunla birlikte panik yaparım.", "b"], ["Önce bir kahve içelim derim.", "c"], ["Durumu ben devralırım.", "d"]]]),
    q(["Yolda kayboldun, şarj %3.", [["Birine sorarım.", "a"], ["Son şarjla herkesi ararım.", "b"], ["Yürümeye devam, bir yere çıkar.", "c"], ["Offline haritam vardı zaten.", "d"]]]),
    q(["Kriz bitti. Ne hissediyorsun?", [["Normal, olur böyle şeyler.", "a"], ["Bitkinim ama gururluyum.", "b"], ["Kriz mi vardı?", "c"], ["Bir dahakine daha iyi plan.", "d"]]]),
  ],
};

export const THEMES: Theme[] = [askKiskanclik, arkadasRolu, krizAni];

export function getTheme(id: string): Theme | undefined {
  return THEMES.find((t) => t.id === id);
}

export function getArchetype(theme: Theme, key: ArchetypeKey): Archetype {
  const a = theme.archetypes.find((x) => x.key === key);
  if (!a) throw new Error(`Arketip bulunamadı: ${theme.id}/${key}`);
  return a;
}
