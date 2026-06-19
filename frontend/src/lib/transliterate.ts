/**
 * Roman (English-script Nepali) -> Devanagari transliteration for names.
 *
 * Nepali names are usually written in roman script that drops the inherent
 * schwa and long-vowel length, so a pure phonetic engine can't always recover
 * the canonical spelling. We therefore use a two-tier approach:
 *
 *   1. NAME_NE — a dictionary of known name tokens mapped to their correct
 *      Devanagari spelling. This guarantees accuracy for the names actually in
 *      the archive plus common Nepali given names / surnames.
 *   2. transliterateToken() — a phonetic fallback for any token not in the
 *      dictionary (e.g. a newly added member whose name nobody has curated).
 *
 * Used by LanguageContext.memberName() when a member has no explicit `nameNe`.
 */

/** Curated token -> Devanagari. Keys are lowercase, whitespace-trimmed. */
const NAME_NE: Record<string, string> = {
  // --- Names present in the archive ---
  kunj: "कुञ्ज",
  makun: "मकुन",
  krishna: "कृष्ण",
  parbat: "पर्वत",
  gorhu: "गोर्हु",
  gorhai: "गोर्हाइ",
  manbodh: "मनबोध",
  antaram: "अन्तराम",
  sivram: "शिवराम",
  shivram: "शिवराम",
  majhi: "माझी",
  majhiyan: "माझियाँ",
  khakhaman: "खखमान",

  // --- Common Nepali given names ---
  ram: "राम",
  shyam: "श्याम",
  hari: "हरि",
  shiva: "शिव",
  shiv: "शिव",
  gopal: "गोपाल",
  govinda: "गोविन्द",
  bishnu: "विष्णु",
  vishnu: "विष्णु",
  prakash: "प्रकाश",
  rajesh: "राजेश",
  ramesh: "रमेश",
  suresh: "सुरेश",
  dinesh: "दिनेश",
  mahesh: "महेश",
  ganesh: "गणेश",
  santosh: "सन्तोष",
  manoj: "मनोज",
  raju: "राजु",
  sita: "सीता",
  gita: "गीता",
  geeta: "गीता",
  laxmi: "लक्ष्मी",
  lakshmi: "लक्ष्मी",
  saraswati: "सरस्वती",
  parvati: "पार्वती",
  durga: "दुर्गा",
  kamala: "कमला",
  bimala: "विमला",
  maya: "माया",
  sunita: "सुनिता",
  anita: "अनिता",
  kabita: "कविता",
  binita: "विनिता",
  radha: "राधा",

  // --- Common middle names / titles ---
  bahadur: "बहादुर",
  kumar: "कुमार",
  kumari: "कुमारी",
  prasad: "प्रसाद",
  devi: "देवी",
  lal: "लाल",
  nath: "नाथ",
  raj: "राज",
  man: "मान",
  bir: "वीर",
  dev: "देव",
  chandra: "चन्द्र",
  narayan: "नारायण",

  // --- Common surnames / castes ---
  thapa: "थापा",
  magar: "मगर",
  gurung: "गुरुङ",
  tamang: "तामाङ",
  rai: "राई",
  limbu: "लिम्बू",
  sherpa: "शेर्पा",
  shrestha: "श्रेष्ठ",
  maharjan: "महर्जन",
  pradhan: "प्रधान",
  newar: "नेवार",
  chaudhary: "चौधरी",
  chaudhari: "चौधरी",
  tharu: "थारू",
  yadav: "यादव",
  sah: "साह",
  shah: "शाह",
  rana: "राणा",
  oli: "ओली",
  poudel: "पौडेल",
  paudel: "पौडेल",
  adhikari: "अधिकारी",
  acharya: "आचार्य",
  bhattarai: "भट्टराई",
  dahal: "दाहाल",
  koirala: "कोइराला",
  khanal: "खनाल",
  sharma: "शर्मा",
  pandey: "पाण्डे",
  pandit: "पण्डित",
  pant: "पन्त",
  joshi: "जोशी",
  bhandari: "भण्डारी",
  karki: "कार्की",
  basnet: "बस्नेत",
  bista: "बिष्ट",
  kc: "के.सी.",
  dangol: "डंगोल",
  manandhar: "मानन्धर",
  bajracharya: "बज्राचार्य",
  tuladhar: "तुलाधर",
  sthapit: "स्थापित",
};

// Multi-character consonants must be tried before single characters.
const CONSONANTS: [string, string][] = [
  ["chh", "छ"],
  ["kh", "ख"],
  ["gh", "घ"],
  ["ng", "ङ"],
  ["ch", "च"],
  ["jh", "झ"],
  ["ny", "ञ"],
  ["th", "थ"],
  ["dh", "ध"],
  ["ph", "फ"],
  ["bh", "भ"],
  ["sh", "श"],
  ["gy", "ज्ञ"],
  ["ks", "क्ष"],
  ["k", "क"],
  ["g", "ग"],
  ["c", "क"],
  ["j", "ज"],
  ["t", "त"],
  ["d", "द"],
  ["n", "न"],
  ["p", "प"],
  ["f", "फ"],
  ["b", "ब"],
  ["m", "म"],
  ["y", "य"],
  ["r", "र"],
  ["l", "ल"],
  ["v", "व"],
  ["w", "व"],
  ["s", "स"],
  ["h", "ह"],
  ["z", "ज"],
  ["q", "क"],
];

// [independent form, matra]. The inherent "a" has an empty matra.
const VOWELS: Record<string, [string, string]> = {
  aa: ["आ", "ा"],
  ai: ["ऐ", "ै"],
  au: ["औ", "ौ"],
  ee: ["ई", "ी"],
  ii: ["ई", "ी"],
  oo: ["ऊ", "ू"],
  uu: ["ऊ", "ू"],
  a: ["अ", ""],
  e: ["ए", "े"],
  i: ["इ", "ि"],
  o: ["ओ", "ो"],
  u: ["उ", "ु"],
};

const VOWEL_KEYS = ["aa", "ai", "au", "ee", "ii", "oo", "uu", "a", "e", "i", "o", "u"];

type Unit = { t: "C"; g: string } | { t: "V"; indep: string; matra: string } | { t: "X"; g: string };

function tokenizeUnits(s: string): Unit[] {
  const units: Unit[] = [];
  let i = 0;
  while (i < s.length) {
    let matched = false;
    for (const [key, glyph] of CONSONANTS) {
      if (s.startsWith(key, i)) {
        units.push({ t: "C", g: glyph });
        i += key.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    for (const key of VOWEL_KEYS) {
      if (s.startsWith(key, i)) {
        const [indep, matra] = VOWELS[key];
        units.push({ t: "V", indep, matra });
        i += key.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    units.push({ t: "X", g: s[i] });
    i += 1;
  }
  return units;
}

function assemble(units: Unit[]): string {
  let out = "";
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.t === "X") {
      out += u.g;
      continue;
    }
    if (u.t === "V") {
      out += u.indep; // independent vowel (word start or after another vowel)
      continue;
    }
    // consonant
    out += u.g;
    const next = units[i + 1];
    if (next && next.t === "V") {
      out += next.matra; // inherent "a" contributes nothing
      i += 1; // consume the vowel
    } else if (next && next.t === "C") {
      out += "्"; // halant joins consonant cluster
    }
    // final consonant: keep the inherent "a" (no halant)
  }
  return out;
}

/** Transliterate a single whitespace-free token to Devanagari. */
export function transliterateToken(token: string): string {
  const trimmed = token.trim();
  if (!trimmed) return token;
  // Already Devanagari? Leave untouched.
  if (/[ऀ-ॿ]/.test(trimmed)) return trimmed;
  const key = trimmed.toLowerCase();
  if (NAME_NE[key]) return NAME_NE[key];
  if (!/[a-z]/i.test(trimmed)) return trimmed; // numbers, punctuation, etc.
  return assemble(tokenizeUnits(key));
}

/** Transliterate a full name (space-separated tokens) to Devanagari. */
export function transliterateName(fullName: string): string {
  if (!fullName) return fullName;
  return fullName
    .trim()
    .split(/(\s+)/) // keep separators
    .map((part) => (/\s/.test(part) ? part : transliterateToken(part)))
    .join("");
}
