import { NOTE_MAX_LENGTH } from "../config";
import { compact, fold, lowerTr, tokens } from "./normalize";

export type ModerationReason =
  | "too_long"
  | "profanity"
  | "insult"
  | "threat"
  | "phone"
  | "email"
  | "link"
  | "social_handle"
  | "name"
  | "dox"
  | "llm_rejected"
  | "llm_unavailable";

export interface ModerationResult {
  allowed: boolean;
  reasons: ModerationReason[];
  /** Kullanıcıya gösterilecek Türkçe açıklama (reddedildiyse). */
  message: string | null;
}

/* Ayırıcı ve leetspeak'e dayanıklı (compact) aranan kökler. Tekrarlanan harfler teklenmiş halde yazılır. */
const PROFANITY_COMPACT = [
  "orospu", "siktir", "sikerim", "sikeyim", "siktim", "yarak", "pezevenk", "aminakoy", "aminakoyim",
  "aminako", "amcik", "kahpe", "ibne", "gavat", "kaltak", "surtuk", "yavsak", "serefsiz", "gotveren", "pust",
];
/* Yalnızca tam sözcük olarak (Türkçe küçük harf, diyakritik korunarak) — "sık" ile "sik" karışmasın diye. */
const PROFANITY_TOKENS = ["amk", "aq", "amq", "oç", "oc", "piç", "göt", "sik", "sikik", "sikko", "mk"];
const INSULT_TOKENS = [
  "aptal", "salak", "ahmak", "gerizekalı", "gerizekali", "beyinsiz", "ezik", "şişko", "şisko", "dangalak",
  "çirkin", "çirkinsin", "aptalsın", "salaksın", "rezil", "zavallı", "öküz",
];

const THREAT_PATTERNS = [
  /oldur(ur|urum|ecegim|ecem|eyim|uruz)/, /gebert/, /geber(sin|eceksin)/, /\bolsen\b/, /dover(im|ecegim|ecem|iz)/,
  /keser(im|iz)/, /bicak(lar|larim)/, /kendini (oldur|as|at)/, /intihar et/, /seni bul(ur|acag|ucam)/,
  /evini (biliyorum|bulurum|bulacag)/, /yakar(im|iz)/, /vurur(um|uz)/, /pisman eder/, /canini yak/, /seni bitir/,
];

const DOX_PATTERNS = [
  /adres/, /sokak/, /mahalle/, /apartman/, /daire no/, /oturdugu/, /oturuyor/, /evi nerede/, /okulu/, /sinifi/,
  /isyeri/, /calistigi/, /ifsa/, /ciplak/, /\bnude/, /sifres/, /tc no/, /kimlik no/, /plakasi/,
];

const SOCIAL_KEYWORDS = /\b(insta|instagram|ig|snap|snapchat|telegram|tg|whatsapp|wp|tiktok|discord|twitter|facebook|fb)\b/;
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/;
const EMAIL_HINT_RE = /\b(gmail|hotmail|outlook|yahoo|icloud|yandex)\b|\[at\]|\(at\)/;
const URL_RE = /(https?:\/\/|www\.)|\b[a-z0-9-]+\.(com|net|org|tr|io|app|me|co|link|ly)\b/i;
const HANDLE_RE = /(^|\s)@[a-z0-9_.]{2,}/i;
const DIGIT_RUN_RE = /\+?\d[\d\s().-]{6,}\d/g;
const TC_RE = /\b[1-9]\d{10}\b/;
const PLATE_RE = /\b(0[1-9]|[1-7]\d|8[01])\s?[a-zçğıöşü]{1,3}\s?\d{2,4}\b/i;

/* Sık Türkçe adlar (ASCII'ye katlanmış). Gündelik sözcükle çakışanlar (Can, Deniz, Umut, Sevgi, Derya, Yağmur...) bilinçli olarak yok. */
const COMMON_NAMES = new Set([
  "ahmet", "mehmet", "mustafa", "ali", "huseyin", "hasan", "ibrahim", "ismail", "osman", "yusuf", "murat", "omer",
  "ramazan", "halil", "suleyman", "abdullah", "mahmut", "recep", "fatih", "emre", "burak", "kemal", "serkan",
  "onur", "gokhan", "cem", "kerem", "berk", "mert", "ege", "efe", "arda", "baris", "tolga", "volkan", "sinan",
  "kaan", "eren", "enes", "furkan", "oguz", "batuhan", "yigit", "alperen", "ayse", "fatma", "emine", "hatice",
  "zeynep", "elif", "meryem", "zehra", "hacer", "merve", "busra", "esra", "ozlem", "ebru", "gamze", "seda",
  "tugba", "kubra", "ceren", "ece", "irem", "buse", "melis", "selin", "asli", "dilara", "nazli", "ilayda",
  "beyza", "sude", "defne", "ecrin", "azra", "nisa", "gizem", "hande", "sibel", "pelin", "burcu", "cansu",
]);
const NAME_SUFFIXES = [
  "", "in", "un", "nin", "nun", "e", "a", "ye", "ya", "i", "u", "yi", "yu", "de", "da", "te", "ta", "den",
  "dan", "ten", "tan", "le", "la", "yle", "yla", "cigim", "cim", "cum", "cugum", "ler", "lar",
];
const NAME_INTRO_RE = /\b(adi|ismi|soyadi|soy adi)\b/;
const CAPITALIZED_PAIR_RE = /([^.!?\s]\s+)([A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,})\s+([A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,})/u;

function looksLikeName(token: string): boolean {
  const t = fold(token);
  for (const name of COMMON_NAMES) {
    if (!t.startsWith(name)) continue;
    const rest = t.slice(name.length);
    if (rest === "") return true;
    if (name.length >= 4 && NAME_SUFFIXES.includes(rest)) return true;
  }
  return false;
}

function hasPhone(text: string): boolean {
  const runs = text.match(DIGIT_RUN_RE) ?? [];
  return runs.some((r) => r.replace(/\D/g, "").length >= 10);
}

const MESSAGES: Record<ModerationReason, string> = {
  too_long: `Not en fazla ${NOTE_MAX_LENGTH} karakter olabilir.`,
  profanity: "Notunda küfür var. AnonAyna'da kırıcı notlar yayınlanmaz.",
  insult: "Notunda hakaret var. Eleştiri olabilir ama aşağılama yayınlanmaz.",
  threat: "Tehdit içeren notlar kabul edilmez.",
  phone: "Telefon numarası paylaşılamaz.",
  email: "E-posta adresi paylaşılamaz.",
  link: "Link paylaşılamaz.",
  social_handle: "Sosyal medya hesabı paylaşılamaz.",
  name: "Notta kimsenin adını yazma. İsim geçen notlar yayınlanmaz.",
  dox: "Adres, okul, kimlik veya özel bilgi ifşası içeren notlar yayınlanmaz.",
  llm_rejected: "Notun güvenlik kontrolünden geçmedi. Daha nazik ve kişisel bilgi içermeyen bir not dene.",
  llm_unavailable: "Not kontrol servisine şu an ulaşılamıyor. Notsuz gönderebilir ya da biraz sonra deneyebilirsin.",
};

/** En fazla iki farklı nedeni tek mesajda birleştirir. */
export function messageFor(reasons: ModerationReason[]): string | null {
  if (!reasons.length) return null;
  return [...new Set(reasons.map((r) => MESSAGES[r]))].slice(0, 2).join(" ");
}

/** Kural tabanlı moderasyon. Belirsiz durumda reddeder (fail-closed). */
export function moderateByRules(raw: string): ModerationResult {
  const text = raw.normalize("NFC").trim();
  const reasons = new Set<ModerationReason>();
  if (!text) return { allowed: true, reasons: [], message: null };

  if ([...text].length > NOTE_MAX_LENGTH) reasons.add("too_long");

  const lower = lowerTr(text);
  const folded = fold(text);
  const comp = compact(text);
  const toks = tokens(text);

  if (PROFANITY_COMPACT.some((p) => comp.includes(p)) || toks.some((t) => PROFANITY_TOKENS.includes(t))) {
    reasons.add("profanity");
  }
  if (toks.some((t) => INSULT_TOKENS.includes(t)) || comp.includes("gerizekali")) reasons.add("insult");
  if (THREAT_PATTERNS.some((re) => re.test(folded))) reasons.add("threat");

  if (EMAIL_RE.test(text) || EMAIL_HINT_RE.test(folded)) reasons.add("email");
  if (hasPhone(text)) reasons.add("phone");
  if (URL_RE.test(lower)) reasons.add("link");
  if (HANDLE_RE.test(text) || SOCIAL_KEYWORDS.test(folded)) reasons.add("social_handle");

  if (TC_RE.test(text) || PLATE_RE.test(text) || DOX_PATTERNS.some((re) => re.test(folded))) reasons.add("dox");

  if (NAME_INTRO_RE.test(folded) || toks.some(looksLikeName) || CAPITALIZED_PAIR_RE.test(text)) {
    reasons.add("name");
  }

  const list = [...reasons];
  return { allowed: list.length === 0, reasons: list, message: messageFor(list) };
}
