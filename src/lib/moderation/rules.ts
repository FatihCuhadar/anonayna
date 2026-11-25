import { NOTE_MAX_LENGTH, REJECT_NOTE_MESSAGE } from "../config";
import { compact, fold, lowerTr, tokens } from "./normalize";

export type ModerationReason =
  | "too_long"
  | "profanity"
  | "identity_attack"
  | "threat"
  | "phone"
  | "email"
  | "iban"
  | "link"
  | "social_handle"
  | "name"
  | "dox"
  | "tckn"
  | "llm_rejected"
  | "llm_unavailable";

export type ModerationFlag = "mild_insult";

export interface ModerationResult {
  allowed: boolean;
  reasons: ModerationReason[];
  flags: ModerationFlag[];
  /** Kullanıcıya gösterilecek metin. İçerik redlerinde yalnızca genel mesaj; eşleşen veri yok. */
  message: string | null;
}

/* Ayırıcı ve leetspeak'e dayanıklı (compact) küfür kökleri. Tekrarlanan harfler teklenmiş halde. */
const PROFANITY_COMPACT = [
  "orospu", "siktir", "sikerim", "sikeyim", "siktim", "yarak", "pezevenk", "aminakoy", "aminakoyim",
  "aminako", "amcik", "kahpe", "gavat", "kaltak", "surtuk", "yavsak", "serefsiz", "gotveren", "pust",
];
const PROFANITY_TOKENS = ["amk", "aq", "amq", "oç", "oc", "piç", "göt", "sik", "sikik", "sikko", "mk"];

/* Kimlik hedefli açık hakaret kökleri (compact) ve grup + saldırı kalıbı. */
const IDENTITY_SLURS_COMPACT = ["ibne"];
const IDENTITY_TOKEN_SLURS = ["ibne", "oç", "oc"];

const IDENTITY_GROUPS = [
  "suriyeli", "multeci", "ermeni", "yahudi", "kurt", "alevi", "sunni", "rum", "pomak", "cingene", "roman",
  "mecusi", "hiristiyan", "musevi", "ateist", "lgbt", "gey", "lezbiyen", "trans", "homoseksuel",
];
const IDENTITY_ATTACK_VERBS = [
  "defol", "kovulsun", "olsun", "pis", "kirli", "asagilik", "insan degil", "it", "kopek",
];

/* Hafif sözler: YAYINLANIR, yalnızca işaretlenir. */
const MILD_INSULT_TOKENS = [
  "salak", "aptal", "ahmak", "gerizekalı", "gerizekali", "dangalak", "ezik", "aptalsın", "salaksın",
  "budala", "gerizekalisin", "aptalsin", "salaksin",
];

const THREAT_PATTERNS = [
  /oldur(ur|urum|ecegim|ecem|eyim|uruz)/, /gebert/, /geber(sin|eceksin)/, /\bolsen\b/, /dover(im|ecegim|ecem|iz)/,
  /keser(im|iz)/, /bicak(lar|larim)/, /kendini (oldur|as|at)/, /intihar et/, /seni bul(ur|acag|ucam)/,
  /evini (biliyorum|bulurum|bulacag)/, /yakar(im|iz)/, /vurur(um|uz)/, /pisman eder/, /canini yak/, /seni bitir/,
];

const DOX_PATTERNS = [
  /adres/, /sokak/, /mahalle/, /apartman/, /daire no/, /oturdugu/, /oturuyor/, /evi nerede/, /okulu/, /sinifi/,
  /isyeri/, /calistigi/, /ifsa/, /ciplak/, /\bnude/, /sifres/, /kimlik no/, /plakasi/,
];

const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/;
const EMAIL_HINT_RE = /\b(gmail|hotmail|outlook|yahoo|icloud|yandex)\b|\[at\]|\(at\)/;
/** Karar metnindeki telefon kalıbı. Ayırıcıları silinmiş halde de aynı kalıp uygulanır. */
const PHONE_RE = /(?:\+90|0)\s*5\d{2}\s*\d{3}\s*\d{2}\s*\d{2}/;
const IBAN_RE = /\bTR\s*\d{2}\s*(?:\d{4}\s*){5}\d{2}\b/i;
const TCKN_RE = /\b[1-9]\d{10}\b/;
const SOCIAL_URL_RE = /(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|t\.me|wa\.me|tiktok\.com)\/[^\s]*/i;
const URL_RE = /(https?:\/\/|www\.)|\b[a-z0-9-]+\.(com|net|org|tr|io|app|me|co|link|ly)\b/i;
const HANDLE_RE = /(^|[^\w])@[a-z0-9_.]{2,}/i;
const SOCIAL_KEYWORDS = /\b(insta|instagram|ig|snap|snapchat|telegram|tg|whatsapp|wp|tiktok|discord|twitter|facebook|fb)\b/;
const PLATE_RE = /\b(0[1-9]|[1-7]\d|8[01])\s?[a-zçğıöşü]{1,3}\s?\d{2,4}\b/i;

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
    if (rest === "" || (name.length >= 4 && NAME_SUFFIXES.includes(rest))) return true;
  }
  return false;
}

function hasPhone(text: string): boolean {
  if (PHONE_RE.test(text)) return true;
  const compactDigits = text.replace(/[().\-\s]/g, "");
  return PHONE_RE.test(compactDigits);
}

function hasIdentityAttack(folded: string, comp: string, toks: string[]): boolean {
  if (IDENTITY_TOKEN_SLURS.some((s) => toks.includes(s)) || IDENTITY_SLURS_COMPACT.some((s) => s.length > 3 && comp.includes(s))) {
    return true;
  }
  // Grup adı + saldırı sözü yan yana veya aynı notta hakaret niyeti.
  const hasGroup = IDENTITY_GROUPS.some((g) => folded.includes(g) || toks.includes(g));
  if (!hasGroup) return false;
  return IDENTITY_ATTACK_VERBS.some((v) => folded.includes(v)) || toks.some((t) => MILD_INSULT_TOKENS.includes(t));
}

export function userMessage(reasons: ModerationReason[]): string | null {
  if (!reasons.length) return null;
  if (reasons.length === 1 && reasons[0] === "too_long") {
    return `Not en fazla ${NOTE_MAX_LENGTH} karakter olabilir.`;
  }
  return REJECT_NOTE_MESSAGE;
}

/** Kural tabanlı moderasyon. LLM kapalıyken veya 429'da da her zaman çalışır. Belirsizlikte ret. */
export function moderateByRules(raw: string): ModerationResult {
  const text = raw.normalize("NFC").trim();
  const reasons = new Set<ModerationReason>();
  const flags = new Set<ModerationFlag>();
  if (!text) return { allowed: true, reasons: [], flags: [], message: null };

  if ([...text].length > NOTE_MAX_LENGTH) reasons.add("too_long");

  const lower = lowerTr(text);
  const folded = fold(text);
  const comp = compact(text);
  const toks = tokens(text);

  if (PROFANITY_COMPACT.some((p) => comp.includes(p)) || toks.some((t) => PROFANITY_TOKENS.includes(t))) {
    reasons.add("profanity");
  }
  if (hasIdentityAttack(folded, comp, toks)) reasons.add("identity_attack");

  if (toks.some((t) => MILD_INSULT_TOKENS.includes(t)) || comp.includes("gerizekali")) {
    flags.add("mild_insult");
  }

  if (THREAT_PATTERNS.some((re) => re.test(folded))) reasons.add("threat");

  if (EMAIL_RE.test(text) || EMAIL_HINT_RE.test(folded)) reasons.add("email");
  if (hasPhone(text)) reasons.add("phone");
  if (IBAN_RE.test(text) || IBAN_RE.test(text.replace(/\s+/g, " "))) reasons.add("iban");
  if (TCKN_RE.test(text) || TCKN_RE.test(text.replace(/\s/g, ""))) reasons.add("tckn");
  if (SOCIAL_URL_RE.test(lower) || URL_RE.test(lower)) reasons.add("link");
  if (HANDLE_RE.test(text) || SOCIAL_KEYWORDS.test(folded)) reasons.add("social_handle");

  if (PLATE_RE.test(text) || DOX_PATTERNS.some((re) => re.test(folded))) reasons.add("dox");
  // TCKN ayrı kod; dox'a da eklenmesin diye "tc no" kalıbını dox'dan çıkardım. "kimlik no" dox kalır.

  if (NAME_INTRO_RE.test(folded) || toks.some(looksLikeName) || CAPITALIZED_PAIR_RE.test(text)) {
    reasons.add("name");
  }

  const list = [...reasons];
  return { allowed: list.length === 0, reasons: list, flags: [...flags], message: userMessage(list) };
}
