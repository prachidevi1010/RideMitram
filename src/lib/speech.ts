import { LANGUAGES, LangCode } from "./translations";

// ---- Speech synthesis ----
let cachedVoices: SpeechSynthesisVoice[] | null = null;
let voiceMissingNotice = false;

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export function isRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
}

export function isAudioSupported(): boolean {
  return typeof window !== "undefined" && ("AudioContext" in window || "webkitAudioContext" in window);
}

export function loadVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  if (cachedVoices && cachedVoices.length) return cachedVoices;
  const v = window.speechSynthesis.getVoices();
  if (v && v.length) cachedVoices = v;
  return v || [];
}

export function refreshVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  cachedVoices = window.speechSynthesis.getVoices() || [];
  return cachedVoices;
}

export function pickVoice(lang: LangCode): { voice: SpeechSynthesisVoice | null; missing: boolean } {
  const voices = loadVoices();
  if (!voices.length) return { voice: null, missing: true };
  const locale = LANGUAGES.find((l) => l.code === lang)?.locale ?? "en-IN";
  // exact locale match
  let v = voices.find((vv) => vv.lang === locale);
  if (!v) v = voices.find((vv) => vv.lang?.toLowerCase().startsWith(locale.split("-")[0].toLowerCase()));
  if (!v) v = voices.find((vv) => vv.lang === "en-IN");
  if (!v) v = voices.find((vv) => vv.lang?.toLowerCase().startsWith("en"));
  if (!v) v = voices[0];
  return { voice: v ?? null, missing: v ? v.lang !== locale : true };
}

export interface SpeakOptions {
  lang: LangCode;
  onEnd?: () => void;
  onStart?: () => void;
  rate?: number;
  pitch?: number;
}

/**
 * Speak text and resolve on onend OR safety timeout.
 * Never call while recognition is running.
 */
export function speak(text: string, opts: SpeakOptions): Promise<void> {
  if (!isSpeechSupported() || !text) {
    opts.onEnd?.();
    return Promise.resolve();
  }
  // cancel any pending speech first
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
  const { voice, missing } = pickVoice(opts.lang);
  voiceMissingNotice = missing;
  const utter = new SpeechSynthesisUtterance(text);
  const locale = LANGUAGES.find((l) => l.code === opts.lang)?.locale ?? "en-IN";
  utter.lang = locale;
  if (voice) utter.voice = voice;
  utter.rate = opts.rate ?? 0.95;
  utter.pitch = opts.pitch ?? 1;

  const safetyMs = Math.max(2500, text.length * 80 + 2000);
  let resolved = false;

  return new Promise<void>((resolve) => {
    const finish = () => {
      if (resolved) return;
      resolved = true;
      clearTimeout(safety);
      try {
        utter.onend = null;
        utter.onerror = null;
      } catch {
        /* ignore */
      }
      opts.onEnd?.();
      resolve();
    };
    const safety = setTimeout(finish, safetyMs);
    utter.onstart = () => opts.onStart?.();
    utter.onend = finish;
    utter.onerror = () => finish();
    try {
      window.speechSynthesis.speak(utter);
    } catch {
      finish();
    }
  });
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
}

export function getVoiceMissingNotice(): boolean {
  return voiceMissingNotice;
}

// ---- Speech recognition ----
export interface RecognitionResult {
  transcript: string;
  confidence: number;
  alternatives: string[];
}

type Listener = (r: RecognitionResult) => void;
type ErrHandler = (err: string) => void;
type EndHandler = () => void;

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

function getRecognitionCtor(): any | null {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

export class ListenerController {
  private rec: RecognitionLike | null = null;
  private active = false;
  private wantActive = false;
  private locale = "en-IN";
  private onResult: Listener | null = null;
  private onErr: ErrHandler | null = null;
  private onEnd: EndHandler | null = null;
  private restartTimer: number | null = null;

  setLocale(locale: string) {
    this.locale = locale;
  }

  /**
   * Start listening. Will auto-restart on end while wantActive is true.
   */
  start(onResult: Listener, onErr: ErrHandler, onEnd?: EndHandler) {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      onErr("unsupported");
      return;
    }
    this.stop();
    this.onResult = onResult;
    this.onErr = onErr;
    this.onEnd = onEnd ?? null;
    this.wantActive = true;
    this.spawn();
  }

  private spawn() {
    const Ctor = getRecognitionCtor();
    if (!Ctor || !this.wantActive) return;
    const rec: RecognitionLike = new Ctor();
    rec.lang = this.locale;
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 3;

    rec.onresult = (e: any) => {
      const res = e.results?.[0]?.[0];
      const transcript = res?.transcript ?? "";
      const confidence = typeof res?.confidence === "number" ? res.confidence : 0;
      const alternatives: string[] = [];
      const alts = e.results?.[0];
      if (alts) {
        for (let i = 1; i < alts.length; i++) {
          if (alts[i]?.transcript) alternatives.push(alts[i].transcript);
        }
      }
      this.onResult?.({ transcript, confidence, alternatives });
    };
    rec.onerror = (e: any) => {
      const err = e?.error ?? "unknown";
      if (err === "no-speech" || err === "aborted") {
        // benign; restart handled by onend
        return;
      }
      if (err === "audio-capture") {
        this.wantActive = false;
        this.onErr?.("audio-capture");
        return;
      }
      if (err === "not-allowed" || err === "service-not-allowed") {
        this.wantActive = false;
        this.onErr?.("not-allowed");
        return;
      }
      if (err === "network") {
        this.wantActive = false;
        this.onErr?.("network");
        return;
      }
    };
    rec.onend = () => {
      this.active = false;
      if (this.wantActive) {
        // restart after a short gap
        if (this.restartTimer) clearTimeout(this.restartTimer);
        this.restartTimer = window.setTimeout(() => this.spawn(), 120);
      } else {
        this.onEnd?.();
      }
    };
    rec.onstart = () => {
      this.active = true;
    };

    this.rec = rec;
    try {
      rec.start();
      this.active = true;
    } catch {
      // sometimes start() throws if called too quickly; retry once
      if (this.restartTimer) clearTimeout(this.restartTimer);
      this.restartTimer = window.setTimeout(() => this.spawn(), 200);
    }
  }

  /** Stop cleanly. onEnd will fire. */
  stop() {
    this.wantActive = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.rec) {
      try {
        this.rec.onend = null;
        this.rec.onerror = null;
        this.rec.onresult = null;
        this.rec.abort();
      } catch {
        /* ignore */
      }
      this.rec = null;
    }
    this.active = false;
    this.onEnd?.();
    this.onEnd = null;
  }

  /** Hard stop without invoking onEnd. */
  cancel() {
    this.wantActive = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.rec) {
      try {
        this.rec.onend = null;
        this.rec.onerror = null;
        this.rec.onresult = null;
        this.rec.abort();
      } catch {
        /* ignore */
      }
      this.rec = null;
    }
    this.active = false;
  }

  isActive() {
    return this.active;
  }
}

// ---- Alert tone (Web Audio) ----
let audioCtx: AudioContext | null = null;

export function playAlertTone(): void {
  if (!isAudioSupported()) return;
  try {
    if (!audioCtx) {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      audioCtx = new AC();
    }
    const ctx = audioCtx;
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    // two-note beep
    const notes = [
      { f: 880, t: 0, d: 0.18 },
      { f: 1175, t: 0.2, d: 0.22 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = n.f;
      gain.gain.setValueAtTime(0.0001, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.25, now + n.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    }
  } catch {
    /* ignore */
  }
}

export function unlockAudio(): void {
  if (!isAudioSupported()) return;
  try {
    if (!audioCtx) {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      audioCtx = new AC();
    }
    const ctx = audioCtx;
    if (ctx && ctx.state === "suspended") ctx.resume();
  } catch {
    /* ignore */
  }
}
