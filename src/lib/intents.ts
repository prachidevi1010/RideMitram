import { LANGUAGES, LangCode } from "./translations";

export type Intent =
  | "ACCEPT"
  | "REJECT"
  | "REPEAT"
  | "DETAILS"
  | "START_TRIP"
  | "END_TRIP"
  | "CALL_CUSTOMER"
  | "EARNINGS"
  | "CANCEL_RIDE"
  | "STOP_DUTY"
  | "START_DUTY"
  | "LANGUAGE_SWITCH"
  | "LANGUAGE_NAME"
  | "NOISE";

export interface DetectedIntent {
  intent: Intent;
  strength: "strong" | "weak" | "none";
  confidence: number; // 0..1 or 0 for unknown
  matchedWord?: string;
  languageCode?: LangCode;
  raw?: string;
}

// --- Indic digit -> Arabic digit map ---
const INDIC_DIGITS: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
  "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
  "౦": "0", "౧": "1", "౨": "2", "౩": "3", "౪": "4",
  "౫": "5", "౬": "6", "౭": "7", "౮": "8", "౯": "9",
  "௦": "0", "௧": "1", "௨": "2", "௩": "3", "௪": "4",
  "௫": "5", "௬": "6", "௭": "7", "௮": "8", "௯": "9",
};

const HINDI_NUMBER_WORDS: Record<string, string> = {
  ek: "1", do: "2", teen: "3", char: "4", chaar: "4",
  paanch: "5", panch: "5", chhe: "6", saat: "7", aath: "8",
  nau: "9", das: "10", "०": "0",
};

const FILLERS = ["bhai", "yaar", "please", "ji", "bhaiya", "anna", "machan", "re", "dear"];

function replaceIndicDigits(s: string): string {
  return s.replace(/[०-९০-৯౦-౯௦-௯]/g, (c) => INDIC_DIGITS[c] ?? c);
}

function stripPunct(s: string): string {
  return s.replace(/[.,!?;:"'।|।\u0964\u0965(){}\[\]]/g, " ");
}

export function normalise(text: string): string {
  let s = (text || "").toLowerCase().trim();
  s = stripPunct(s);
  s = replaceIndicDigits(s);
  s = s.replace(/\s+/g, " ");
  // map Hindi number words
  const words = s.split(" ").map((w) => HINDI_NUMBER_WORDS[w] ?? w);
  // strip filler words only when attached-like (we just remove standalone fillers)
  const filtered = words.filter((w) => w && !FILLERS.includes(w));
  // but keep "haanji" etc which won't be split out
  return filtered.join(" ").trim();
}

// --- Keyword dictionary ---
interface KeywordEntry {
  word: string;
  intent: Intent;
  strength: "strong" | "weak";
}

const KEYWORDS: KeywordEntry[] = [
  // ACCEPT strong
  { word: "haan", intent: "ACCEPT", strength: "strong" },
  { word: "haanji", intent: "ACCEPT", strength: "strong" },
  { word: "han", intent: "ACCEPT", strength: "strong" },
  { word: "accept", intent: "ACCEPT", strength: "strong" },
  { word: "aksept", intent: "ACCEPT", strength: "strong" },
  { word: "yes", intent: "ACCEPT", strength: "strong" },
  { word: "theek", intent: "ACCEPT", strength: "strong" },
  { word: "thik", intent: "ACCEPT", strength: "strong" },
  { word: "lelo", intent: "ACCEPT", strength: "strong" },
  { word: "le", intent: "ACCEPT", strength: "strong" },
  { word: "kardo", intent: "ACCEPT", strength: "strong" },
  { word: "avunu", intent: "ACCEPT", strength: "strong" },
  { word: "seri", intent: "ACCEPT", strength: "strong" },
  { word: "ஆமாம்", intent: "ACCEPT", strength: "strong" },
  { word: "ஆம்", intent: "ACCEPT", strength: "strong" },
  { word: "சரி", intent: "ACCEPT", strength: "strong" },
  { word: "అవును", intent: "ACCEPT", strength: "strong" },
  { word: "ఓకే", intent: "ACCEPT", strength: "strong" },
  { word: "হ্যাঁ", intent: "ACCEPT", strength: "strong" },
  { word: "হ্যা", intent: "ACCEPT", strength: "strong" },
  { word: "ठीक", intent: "ACCEPT", strength: "strong" },
  { word: "हाँ", intent: "ACCEPT", strength: "strong" },
  { word: "हां", intent: "ACCEPT", strength: "strong" },
  { word: "ले", intent: "ACCEPT", strength: "strong" },
  { word: "स्वीकार", intent: "ACCEPT", strength: "strong" },
  { word: "hoy", intent: "ACCEPT", strength: "strong" },
  { word: "होय", intent: "ACCEPT", strength: "strong" },
  { word: "ok", intent: "ACCEPT", strength: "weak" },
  { word: "okay", intent: "ACCEPT", strength: "weak" },
  { word: "achha", intent: "ACCEPT", strength: "weak" },
  { word: "aachha", intent: "ACCEPT", strength: "weak" },
  { word: "sari", intent: "ACCEPT", strength: "weak" },
  { word: "जी", intent: "ACCEPT", strength: "weak" },
  { word: "ओके", intent: "ACCEPT", strength: "weak" },
  { word: "ha", intent: "ACCEPT", strength: "weak" },
  { word: "ji", intent: "ACCEPT", strength: "weak" },

  // REJECT
  { word: "nahi", intent: "REJECT", strength: "strong" },
  { word: "nahin", intent: "REJECT", strength: "strong" },
  { word: "nai", intent: "REJECT", strength: "strong" },
  { word: "no", intent: "REJECT", strength: "strong" },
  { word: "skip", intent: "REJECT", strength: "strong" },
  { word: "mat", intent: "REJECT", strength: "strong" },
  { word: "cancel", intent: "REJECT", strength: "strong" },
  { word: "venda", intent: "REJECT", strength: "strong" },
  { word: "vaddu", intent: "REJECT", strength: "strong" },
  { word: "nako", intent: "REJECT", strength: "strong" },
  { word: "இல்லை", intent: "REJECT", strength: "strong" },
  { word: "வேண்டாம்", intent: "REJECT", strength: "strong" },
  { word: "వద్దు", intent: "REJECT", strength: "strong" },
  { word: "లేదు", intent: "REJECT", strength: "strong" },
  { word: "না", intent: "REJECT", strength: "strong" },
  { word: "नहीं", intent: "REJECT", strength: "strong" },
  { word: "नही", intent: "REJECT", strength: "strong" },
  { word: "नको", intent: "REJECT", strength: "strong" },
  { word: "मत", intent: "REJECT", strength: "strong" },
  { word: "स्किप", intent: "REJECT", strength: "strong" },
  { word: "na", intent: "REJECT", strength: "strong" },

  // REPEAT
  { word: "repeat", intent: "REPEAT", strength: "strong" },
  { word: "again", intent: "REPEAT", strength: "strong" },
  { word: "dobara", intent: "REPEAT", strength: "strong" },
  { word: "phir", intent: "REPEAT", strength: "strong" },
  { word: "dubara", intent: "REPEAT", strength: "strong" },
  { word: "marubadi", intent: "REPEAT", strength: "strong" },
  { word: "malli", intent: "REPEAT", strength: "strong" },
  { word: "once", intent: "REPEAT", strength: "strong" },
  { word: "फिर", intent: "REPEAT", strength: "strong" },
  { word: "दोबारा", intent: "REPEAT", strength: "strong" },
  { word: "மறுபடி", intent: "REPEAT", strength: "strong" },
  { word: "మళ్ళీ", intent: "REPEAT", strength: "strong" },

  // DETAILS
  { word: "details", intent: "DETAILS", strength: "strong" },
  { word: "kitna", intent: "DETAILS", strength: "strong" },
  { word: "kitni", intent: "DETAILS", strength: "strong" },
  { word: "fare", intent: "DETAILS", strength: "strong" },
  { word: "paisa", intent: "DETAILS", strength: "strong" },
  { word: "customer", intent: "DETAILS", strength: "strong" },
  { word: "विवरण", intent: "DETAILS", strength: "strong" },
  { word: "कितना", intent: "DETAILS", strength: "strong" },

  // TRIP COMMANDS
  { word: "start", intent: "START_TRIP", strength: "strong" },
  { word: "shuru", intent: "START_TRIP", strength: "strong" },
  { word: "शुरू", intent: "START_TRIP", strength: "strong" },
  { word: "தொடங்கு", intent: "START_TRIP", strength: "strong" },
  { word: "మొదలు", intent: "START_TRIP", strength: "strong" },
  { word: "end", intent: "END_TRIP", strength: "strong" },
  { word: "khatam", intent: "END_TRIP", strength: "strong" },
  { word: "samapt", intent: "END_TRIP", strength: "strong" },
  { word: "खत्म", intent: "END_TRIP", strength: "strong" },
  { word: "முடி", intent: "END_TRIP", strength: "strong" },
  { word: "ముగించు", intent: "END_TRIP", strength: "strong" },
  { word: "call", intent: "CALL_CUSTOMER", strength: "strong" },
  { word: "kôl", intent: "CALL_CUSTOMER", strength: "strong" },
  { word: "कॉल", intent: "CALL_CUSTOMER", strength: "strong" },
  { word: "earnings", intent: "EARNINGS", strength: "strong" },
  { word: "kamai", intent: "EARNINGS", strength: "strong" },
  { word: "कमाई", intent: "EARNINGS", strength: "strong" },
  { word: "aaj", intent: "EARNINGS", strength: "strong" },
  { word: "आज", intent: "EARNINGS", strength: "strong" },
  { word: "cancel", intent: "CANCEL_RIDE", strength: "strong" },
  { word: "radd", intent: "CANCEL_RIDE", strength: "strong" },
  { word: "रद्द", intent: "CANCEL_RIDE", strength: "strong" },
];

// Language name keywords (for both setup and switching)
export const LANGUAGE_KEYWORDS: { code: LangCode; words: string[] }[] = [
  { code: "hi", words: ["hindi", "हिंदी", "हिन्दी", "hindhi"] },
  { code: "en", words: ["english", "इंग्लिश", "अंग्रेज़ी", "angrezi"] },
  { code: "ta", words: ["tamil", "தமிழ்", "तमिल", "tamizh"] },
  { code: "te", words: ["telugu", "తెలుగు", "तेलुगु", "telugu"] },
  { code: "bn", words: ["bengali", "বাংলা", "बंगाली", "bangla"] },
  { code: "mr", words: ["marathi", "मराठी", "मराठी"] },
];

// language switch command keywords
const LANG_SWITCH_WORDS = ["language", "bhasha", "switch", "change", "bolo", "mein", "में", "भाषा", "बदल", "मोहिना", "मोला"];

// stop / start duty
const STOP_DUTY_WORDS = ["stop", "band", "bandh", "बंद", "நிறுத்து", "ఆపు", "थांब"];
const START_DUTY_WORDS = ["start", "duty", "shuru", "ड्यूटी", "शुरू", "தொடங்கு", "మొదలు"];

// --- Levenshtein ---
function lev(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function allowedDistance(w: string): number {
  if (w.length <= 3) return 0;
  if (w.length <= 6) return 1;
  return 2;
}

function wordMatches(a: string, b: string): boolean {
  if (a === b) return true;
  return lev(a, b) <= Math.max(allowedDistance(a), allowedDistance(b));
}

interface MatchResult {
  entry: KeywordEntry;
  word: string;
}

function matchWord(word: string): MatchResult | null {
  let best: MatchResult | null = null;
  let bestDist = Infinity;
  for (const entry of KEYWORDS) {
    if (wordMatches(word, entry.word)) {
      const d = lev(word, entry.word);
      if (d < bestDist) {
        bestDist = d;
        best = { entry, word };
      }
    }
  }
  return best;
}

function matchLanguage(word: string): LangCode | null {
  for (const lang of LANGUAGE_KEYWORDS) {
    for (const w of lang.words) {
      if (wordMatches(word, w)) return lang.code;
    }
  }
  return null;
}

function containsAny(words: string[], list: string[]): boolean {
  return words.some((w) => list.some((lw) => wordMatches(w, lw)));
}

/**
 * Detect intent from a transcript. Uses the combined dictionary of ALL languages.
 * Returns last intent if both ACCEPT and REJECT appear.
 */
export function detectIntent(
  transcript: string,
  confidence: number, // 0 or undefined => unknown
  alternatives: string[] = []
): DetectedIntent {
  const all = [transcript, ...alternatives];
  let best: DetectedIntent = {
    intent: "NOISE",
    strength: "none",
    confidence: confidence || 0,
    raw: transcript,
  };

  // Try each alternative; pick the one with the strongest match
  for (const alt of all) {
    const norm = normalise(alt);
    if (!norm) continue;
    const words = norm.split(" ").filter(Boolean);

    // Language switch detection
    if (containsAny(words, LANG_SWITCH_WORDS)) {
      for (const w of words) {
        const lc = matchLanguage(w);
        if (lc) {
          return {
            intent: "LANGUAGE_SWITCH",
            strength: "strong",
            confidence: confidence || 0,
            matchedWord: w,
            languageCode: lc,
            raw: transcript,
          };
        }
      }
    }
    // bare language name (setup)
    for (const w of words) {
      const lc = matchLanguage(w);
      if (lc && words.length <= 3) {
        return {
          intent: "LANGUAGE_NAME",
          strength: "strong",
          confidence: confidence || 0,
          matchedWord: w,
          languageCode: lc,
          raw: transcript,
        };
      }
    }

    // stop duty / start duty
    if (containsAny(words, STOP_DUTY_WORDS)) {
      return { intent: "STOP_DUTY", strength: "strong", confidence: confidence || 0, matchedWord: "stop", raw: transcript };
    }
    if (containsAny(words, START_DUTY_WORDS)) {
      // could be start trip; disambiguate later in state machine
      const r: DetectedIntent = { intent: "START_DUTY", strength: "strong", confidence: confidence || 0, matchedWord: "start", raw: transcript };
      // also capture as candidate
      if (best.strength === "none") best = r;
      else {
        // keep strongest
        if (r.strength === "strong") best = r;
      }
      continue;
    }

    // Scan all words for keyword matches; collect in order to resolve LAST intent
    const matches: MatchResult[] = [];
    for (const w of words) {
      const m = matchWord(w);
      if (m) matches.push(m);
    }

    if (matches.length === 0) {
      // long sentence with no keyword => noise
      if (words.length > 6) continue;
      if (words.length === 1) continue; // one-word no match
      // else keep as noise
      continue;
    }

    // If ACCEPT and REJECT both appear, use the LAST
    const last = matches[matches.length - 1];
    const candidate: DetectedIntent = {
      intent: last.entry.intent,
      strength: last.entry.strength,
      confidence: confidence || 0,
      matchedWord: last.word,
      raw: transcript,
    };

    if (best.strength === "none") best = candidate;
    else if (candidate.strength === "strong" && best.strength === "weak") best = candidate;
    else if (candidate.strength === "strong" && best.strength === "strong") {
      // keep last-spoken preference: replace
      best = candidate;
    }
  }

  return best;
}

export function detectLanguageName(transcript: string): LangCode | null {
  const norm = normalise(transcript);
  if (!norm) return null;
  const words = norm.split(" ").filter(Boolean);
  for (const w of words) {
    const lc = matchLanguage(w);
    if (lc) return lc;
  }
  return null;
}

export function detectLanguageSwitch(transcript: string): LangCode | null {
  const norm = normalise(transcript);
  if (!norm) return null;
  const words = norm.split(" ").filter(Boolean);
  if (!containsAny(words, LANG_SWITCH_WORDS)) {
    // still allow bare language name
  }
  for (const w of words) {
    const lc = matchLanguage(w);
    if (lc) return lc;
  }
  return null;
}

export { LANGUAGES };
