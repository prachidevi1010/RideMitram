import { useCallback, useEffect, useRef, useState } from "react";
import { t, LANGUAGES, LangCode } from "./translations";
import { detectIntent, DetectedIntent } from "./intents";
import { randomRide, nextRideDelayMs, Ride } from "./rides";
import {
  speak,
  stopSpeaking,
  ListenerController,
  playAlertTone,
  unlockAudio,
  isRecognitionSupported,
  isSpeechSupported,
  RecognitionResult,
  refreshVoices,
  getVoiceMissingNotice,
} from "./speech";

export type MachineState =
  | "GATE"
  | "SETUP"
  | "IDLE"
  | "OFFERING"
  | "AWAITING_RESPONSE"
  | "CONFIRMING_ACCEPT"
  | "ACCEPTED"
  | "CONFIRMING_TRIP"
  | "TRIP_STARTED"
  | "TRIP_ENDED";

export type VisualState = "idle" | "speaking" | "listening" | "error" | "accepted";

export interface VoiceLogEntry {
  time: string;
  transcript: string;
  confidence: number;
  intent: string;
  action: string;
}

export interface Settings {
  noiseTest: boolean;
  alwaysListeningIdle: boolean;
  autoRequest: boolean;
}

interface Earnings {
  total: number;
}

const LANG_KEY = "ridemitram_lang";
const EARN_KEY = "ridemitram_earnings";

function loadLang(): LangCode | null {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v && LANGUAGES.some((l) => l.code === v)) return v as LangCode;
  } catch {
    /* ignore */
  }
  return null;
}

function saveLang(l: LangCode) {
  try {
    localStorage.setItem(LANG_KEY, l);
  } catch {
    /* ignore */
  }
}

function loadEarnings(): number {
  try {
    const v = localStorage.getItem(EARN_KEY);
    if (v) return Number(v) || 0;
  } catch {
    /* ignore */
  }
  return 0;
}

function saveEarnings(n: number) {
  try {
    localStorage.setItem(EARN_KEY, String(n));
  } catch {
    /* ignore */
  }
}

function nowTime(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function useDutyMachine() {
  const [state, setState] = useState<MachineState>("GATE");
  const [visual, setVisual] = useState<VisualState>("idle");
  const [lang, setLang] = useState<LangCode>("hi");
  const [hasLang, setHasLang] = useState<boolean>(() => loadLang() !== null);
  const [caption, setCaption] = useState<string>("");
  const [currentRide, setCurrentRide] = useState<Ride | null>(null);
  const [earnings, setEarnings] = useState<number>(() => loadEarnings());
  const [countdown, setCountdown] = useState<number>(0);
  const [countdownMax, setCountdownMax] = useState<number>(7);
  const [showBigButtons, setShowBigButtons] = useState<boolean>(false);
  const [voiceMissing, setVoiceMissing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [log, setLog] = useState<VoiceLogEntry[]>([]);
  const [settings, setSettings] = useState<Settings>({
    noiseTest: false,
    alwaysListeningIdle: true,
    autoRequest: true,
  });
  const [calling, setCalling] = useState<boolean>(false);

  // refs
  const stateRef = useRef<MachineState>("GATE");
  const langRef = useRef<LangCode>("hi");
  const rideRef = useRef<Ride | null>(null);
  const repeatCountRef = useRef<number>(0);
  const failCountRef = useRef<number>(0);
  const responseWindowTimer = useRef<number | null>(null);
  const autoRequestTimer = useRef<number | null>(null);
  const countdownTimer = useRef<number | null>(null);
  const totalResponseTimer = useRef<number | null>(null);
  const listener = useRef<ListenerController | null>(null);
  const weakAcceptPending = useRef<boolean>(false);
  const settingsRef = useRef<Settings>(settings);
  const earningsRef = useRef<number>(earnings);
  const hasLangRef = useRef<boolean>(hasLang);
  const supportingRef = useRef<boolean>(isRecognitionSupported() && isSpeechSupported());

  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { rideRef.current = currentRide; }, [currentRide]);
  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { earningsRef.current = earnings; }, [earnings]);
  useEffect(() => { hasLangRef.current = hasLang; }, [hasLang]);

  // init listener
  if (!listener.current && supportingRef.current) {
    listener.current = new ListenerController();
  }

  const addLog = useCallback((e: VoiceLogEntry) => {
    setLog((prev) => [e, ...prev].slice(0, 8));
  }, []);

  const clearTimers = useCallback(() => {
    if (responseWindowTimer.current) { clearTimeout(responseWindowTimer.current); responseWindowTimer.current = null; }
    if (autoRequestTimer.current) { clearTimeout(autoRequestTimer.current); autoRequestTimer.current = null; }
    if (countdownTimer.current) { clearInterval(countdownTimer.current); countdownTimer.current = null; }
    if (totalResponseTimer.current) { clearTimeout(totalResponseTimer.current); totalResponseTimer.current = null; }
  }, []);

  const stopListen = useCallback(() => {
    listener.current?.stop();
  }, []);

  const stopAll = useCallback(() => {
    clearTimers();
    stopSpeaking();
    stopListen();
    setVisual("idle");
    setCountdown(0);
    setShowBigButtons(false);
    setCalling(false);
    weakAcceptPending.current = false;
    repeatCountRef.current = 0;
    failCountRef.current = 0;
  }, [clearTimers, stopListen]);

  // ---- Speech helper: speak then wait 300ms ----
  const speakThen = useCallback(async (text: string, after?: () => void) => {
    stopListen();
    setVisual("speaking");
    setCaption(text);
    await speak(text, { lang: langRef.current });
    await new Promise((r) => setTimeout(r, 300));
    after?.();
  }, [stopListen]);

  // ---- Listening helpers ----
  const startResponseWindow = useCallback((seconds: number, onTimeout: () => void) => {
    if (responseWindowTimer.current) clearTimeout(responseWindowTimer.current);
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    setCountdownMax(seconds);
    setCountdown(seconds);
    const start = Date.now();
    countdownTimer.current = window.setInterval(() => {
      const remain = Math.max(0, seconds - (Date.now() - start) / 1000);
      setCountdown(remain);
      if (remain <= 0) {
        if (countdownTimer.current) clearInterval(countdownTimer.current);
        countdownTimer.current = null;
      }
    }, 100);
    responseWindowTimer.current = window.setTimeout(() => {
      if (countdownTimer.current) { clearInterval(countdownTimer.current); countdownTimer.current = null; }
      onTimeout();
    }, seconds * 1000);
  }, []);

  const pauseCountdown = useCallback(() => {
    if (countdownTimer.current) { clearInterval(countdownTimer.current); countdownTimer.current = null; }
    if (responseWindowTimer.current) { clearTimeout(responseWindowTimer.current); responseWindowTimer.current = null; }
  }, []);

  // ---- Intent handling for ride offer ----
  const handleRideIntent = useCallback((det: DetectedIntent) => {
    const T = t(langRef.current);
    const st = stateRef.current;
    // weak accept confirmation
    if (weakAcceptPending.current) {
      if (det.intent === "ACCEPT" && det.strength === "strong") {
        weakAcceptPending.current = false;
        acceptRide();
        return;
      }
      if (det.intent === "REJECT") {
        weakAcceptPending.current = false;
        skipRide();
        return;
      }
      // unclear -> ask again
      speakThen(T.confirmAccept, () => listenForResponse(7));
      return;
    }

    if (det.intent === "ACCEPT") {
      if (det.strength === "weak") {
        weakAcceptPending.current = true;
        speakThen(T.confirmAccept, () => listenForResponse(7));
        return;
      }
      acceptRide();
      return;
    }
    if (det.intent === "REJECT") {
      skipRide();
      return;
    }
    if (det.intent === "REPEAT") {
      if (repeatCountRef.current >= 2) {
        speakThen(T.repeatLimit, () => listenForResponse(7));
        return;
      }
      repeatCountRef.current += 1;
      offerRide(rideRef.current!, true);
      return;
    }
    if (det.intent === "DETAILS") {
      const r = rideRef.current!;
      speakThen(T.detailsReply({ km: String(r.km), fare: String(r.fare), eta: String(r.eta) }), () => listenForResponse(7));
      return;
    }
    // LANGUAGE_SWITCH during offering
    if (det.intent === "LANGUAGE_SWITCH" && det.languageCode) {
      changeLanguage(det.languageCode, () => listenForResponse(7));
      return;
    }
    // STOP_DUTY during offering -> stop
    if (det.intent === "STOP_DUTY") {
      stopDuty();
      return;
    }
    // noise / unknown
    failCountRef.current += 1;
    if (failCountRef.current >= 2) {
      // show big buttons, pause countdown, total 20s
      pauseCountdown();
      setShowBigButtons(true);
      speakThen(T.useButtons, () => {
        // keep listening in background
        listenBackground();
        // total 20s auto-skip from first response window start
        if (totalResponseTimer.current) clearTimeout(totalResponseTimer.current);
        totalResponseTimer.current = window.setTimeout(() => {
          if (stateRef.current === "AWAITING_RESPONSE" || stateRef.current === "CONFIRMING_ACCEPT") {
            skipRide();
          }
        }, 20000);
      });
      return;
    }
    speakThen(T.didntCatch, () => listenForResponse(7));
  }, []);

  // background listening (no countdown) after big buttons shown
  const listenBackground = useCallback(() => {
    if (!listener.current) return;
    setVisual("listening");
    const locale = LANGUAGES.find((l) => l.code === langRef.current)?.locale ?? "en-IN";
    listener.current.setLocale(locale);
    listener.current.start(
      (res) => onRecognition(res, (det) => handleRideIntent(det)),
      (err) => onRecognitionError(err),
    );
  }, [handleRideIntent]);

  const onRecognition = useCallback((res: RecognitionResult, handle: (det: DetectedIntent) => void) => {
    let { transcript, confidence, alternatives } = res;
    if (settingsRef.current.noiseTest) {
      transcript = garble(transcript);
      confidence = 0.3;
      alternatives = [];
    }
    const det = detectIntent(transcript, confidence, alternatives);
    addLog({
      time: nowTime(),
      transcript,
      confidence,
      intent: det.intent === "NOISE" ? "ignored" : det.intent,
      action: actionForIntent(det),
    });
    if (det.intent === "NOISE") return;
    if (confidence > 0 && confidence < 0.6 && det.strength !== "strong") {
      // low confidence; treat as didntcatch but only via flow
      handle({ ...det, intent: "NOISE" });
      return;
    }
    handle(det);
  }, [addLog]);

  const onRecognitionError = useCallback((err: string) => {
    const T = t(langRef.current);
    if (err === "not-allowed") {
      setVisual("error");
      setErrorMsg(T.micBlocked);
      setCaption(T.micBlocked);
      stopAll();
      return;
    }
    if (err === "network") {
      setVisual("error");
      setErrorMsg(T.needInternet);
      setCaption(T.needInternet);
      stopAll();
      return;
    }
    if (err === "unsupported") {
      setVisual("error");
      setErrorMsg(T.unsupported);
      setCaption(T.unsupported);
      return;
    }
    // audio-capture etc.
    setVisual("error");
    setErrorMsg(T.didntCatch);
  }, [stopAll]);

  const listenForResponse = useCallback((seconds: number) => {
    if (!listener.current) return;
    setState("AWAITING_RESPONSE");
    setVisual("listening");
    setShowBigButtons(false);
    startResponseWindow(seconds, () => {
      // timeout
      const T = t(langRef.current);
      stopListen();
      setVisual("speaking");
      setCaption(T.noResponse);
      speak(T.noResponse, { lang: langRef.current }).then(() => {
        setTimeout(() => {
          setState("IDLE");
          setVisual("idle");
          setCurrentRide(null);
          failCountRef.current = 0;
          repeatCountRef.current = 0;
          maybeScheduleAutoRequest();
        }, 300);
      });
    });
    const locale = LANGUAGES.find((l) => l.code === langRef.current)?.locale ?? "en-IN";
    listener.current.setLocale(locale);
    listener.current.start(
      (res) => onRecognition(res, handleRideIntent),
      (err) => onRecognitionError(err),
    );
  }, [startResponseWindow, stopListen, handleRideIntent, onRecognition, onRecognitionError]);

  // ---- Ride offer ----
  const offerRide = useCallback((ride: Ride, isRepeat = false) => {
    if (!isRepeat) {
      repeatCountRef.current = 0;
      failCountRef.current = 0;
    }
    setCurrentRide(ride);
    setState("OFFERING");
    setVisual("speaking");
    setShowBigButtons(false);
    stopListen();
    if (!isRepeat) {
      playAlertTone();
    }
    const T = t(langRef.current);
    const text = T.newRide({ pickup: ride.pickup, drop: ride.drop, km: String(ride.km), fare: String(ride.fare), eta: String(ride.eta) });
    setCaption(text);
    speak(text, { lang: langRef.current }).then(() => {
      setTimeout(() => {
        if (stateRef.current === "OFFERING") {
          listenForResponse(7);
        }
      }, 300);
    });
  }, [stopListen, listenForResponse]);

  const acceptRide = useCallback(() => {
    const T = t(langRef.current);
    setState("ACCEPTED");
    setVisual("accepted");
    setShowBigButtons(false);
    clearTimers();
    stopListen();
    setCaption(T.accepted);
    speak(T.accepted, { lang: langRef.current }).then(() => {
      setTimeout(() => {
        if (stateRef.current === "ACCEPTED") {
          listenTripCommands();
        }
      }, 300);
    });
  }, [clearTimers, stopListen]);

  const skipRide = useCallback(() => {
    const T = t(langRef.current);
    clearTimers();
    stopListen();
    setShowBigButtons(false);
    setState("IDLE");
    setVisual("speaking");
    setCaption(T.skipped);
    failCountRef.current = 0;
    repeatCountRef.current = 0;
    setCurrentRide(null);
    speak(T.skipped, { lang: langRef.current }).then(() => {
      setTimeout(() => {
        setVisual("idle");
        maybeScheduleAutoRequest();
      }, 300);
    });
  }, [clearTimers, stopListen]);

  // ---- Trip commands ----
  const listenTripCommands = useCallback(() => {
    if (!listener.current) return;
    setState("ACCEPTED");
    setVisual("listening");
    const locale = LANGUAGES.find((l) => l.code === langRef.current)?.locale ?? "en-IN";
    listener.current.setLocale(locale);
    listener.current.start(
      (res) => onRecognition(res, handleTripIntent),
      (err) => onRecognitionError(err),
    );
  }, [onRecognition, onRecognitionError]);

  const handleTripIntent = useCallback((det: DetectedIntent) => {
    const T = t(langRef.current);
    const st = stateRef.current;
    // if we're confirming a trip action
    if (st === "CONFIRMING_TRIP") {
      if (det.intent === "ACCEPT" && det.strength === "strong") {
        executeConfirmedTripAction();
        return;
      }
      if (det.intent === "REJECT") {
        // abort confirmation
        setState("ACCEPTED");
        setVisual("listening");
        listenTripCommands();
        return;
      }
      // unclear
      speakThen(T.didntCatch, () => listenTripCommands());
      return;
    }

    if (det.intent === "START_TRIP") {
      pendingTripActionRef.current = "start";
      setState("CONFIRMING_TRIP");
      speakThen(T.confirmStartTrip, () => listenConfirmTrip());
      return;
    }
    if (det.intent === "END_TRIP") {
      pendingTripActionRef.current = "end";
      setState("CONFIRMING_TRIP");
      speakThen(T.confirmEndTrip, () => listenConfirmTrip());
      return;
    }
    if (det.intent === "CALL_CUSTOMER") {
      pendingTripActionRef.current = "call";
      setState("CONFIRMING_TRIP");
      speakThen(T.confirmCall, () => listenConfirmTrip());
      return;
    }
    if (det.intent === "CANCEL_RIDE" || (det.intent === "REJECT" && st === "ACCEPTED")) {
      pendingTripActionRef.current = "cancel";
      setState("CONFIRMING_TRIP");
      speakThen(T.confirmCancel, () => listenConfirmTrip());
      return;
    }
    if (det.intent === "EARNINGS") {
      const total = String(earningsRef.current);
      speakThen(T.earnings(total), () => listenTripCommands());
      return;
    }
    if (det.intent === "LANGUAGE_SWITCH" && det.languageCode) {
      changeLanguage(det.languageCode, () => listenTripCommands());
      return;
    }
    if (det.intent === "STOP_DUTY") {
      stopDuty();
      return;
    }
    // noise -> ignore
  }, [speakThen, listenTripCommands]);

  const pendingTripActionRef = useRef<"start" | "end" | "call" | "cancel" | null>(null);

  const listenConfirmTrip = useCallback(() => {
    if (!listener.current) return;
    setVisual("listening");
    const locale = LANGUAGES.find((l) => l.code === langRef.current)?.locale ?? "en-IN";
    listener.current.setLocale(locale);
    listener.current.start(
      (res) => onRecognition(res, handleTripIntent),
      (err) => onRecognitionError(err),
    );
  }, [onRecognition, onRecognitionError, handleTripIntent]);

  const executeConfirmedTripAction = useCallback(() => {
    const T = t(langRef.current);
    const action = pendingTripActionRef.current;
    pendingTripActionRef.current = null;
    if (action === "start") {
      setState("TRIP_STARTED");
      setVisual("accepted");
      setCaption(T.tripStarted);
      speak(T.tripStarted, { lang: langRef.current }).then(() => {
        setTimeout(() => {
          if (stateRef.current === "TRIP_STARTED") {
            listenTripCommands();
          }
        }, 300);
      });
      return;
    }
    if (action === "end") {
      const r = rideRef.current;
      const fare = r ? r.fare : 0;
      const newTotal = earningsRef.current + fare;
      setEarnings(newTotal);
      saveEarnings(newTotal);
      setState("TRIP_ENDED");
      setVisual("speaking");
      const text = T.tripEnded(String(fare));
      setCaption(text);
      speak(text, { lang: langRef.current }).then(() => {
        setTimeout(() => {
          setState("IDLE");
          setVisual("idle");
          setCurrentRide(null);
          rideRef.current = null;
          maybeScheduleAutoRequest();
        }, 300);
      });
      return;
    }
    if (action === "call") {
      setCalling(true);
      setCaption(T.calling);
      speak(T.calling, { lang: langRef.current }).then(() => {
        setTimeout(() => {
          setCalling(false);
          if (stateRef.current === "CONFIRMING_TRIP" || stateRef.current === "ACCEPTED") {
            setState("ACCEPTED");
            listenTripCommands();
          }
        }, 2000);
      });
      return;
    }
    if (action === "cancel") {
      setState("IDLE");
      setVisual("speaking");
      setCaption(T.rideCancelled);
      speak(T.rideCancelled, { lang: langRef.current }).then(() => {
        setTimeout(() => {
          setVisual("idle");
          setCurrentRide(null);
          rideRef.current = null;
          maybeScheduleAutoRequest();
        }, 300);
      });
      return;
    }
  }, [listenTripCommands]);

  // ---- IDLE listening (always-listen) ----
  const listenIdle = useCallback(() => {
    if (!listener.current) return;
    if (!settingsRef.current.alwaysListeningIdle) return;
    if (stateRef.current !== "IDLE") return;
    setVisual("listening");
    const locale = LANGUAGES.find((l) => l.code === langRef.current)?.locale ?? "en-IN";
    listener.current.setLocale(locale);
    listener.current.start(
      (res) => onRecognition(res, handleIdleIntent),
      (err) => onRecognitionError(err),
    );
  }, [onRecognition, onRecognitionError]);

  const handleIdleIntent = useCallback((det: DetectedIntent) => {
    if (det.intent === "STOP_DUTY") {
      stopDuty();
      return;
    }
    if (det.intent === "LANGUAGE_SWITCH" && det.languageCode) {
      changeLanguage(det.languageCode, () => listenIdle());
      return;
    }
    if (det.intent === "LANGUAGE_NAME" && det.languageCode) {
      changeLanguage(det.languageCode, () => listenIdle());
      return;
    }
    if (det.intent === "EARNINGS") {
      const T = t(langRef.current);
      const total = String(earningsRef.current);
      speakThen(T.earnings(total), () => listenIdle());
      return;
    }
    // ignore noise in idle
  }, [speakThen, listenIdle]);

  // ---- Auto request scheduling ----
  const maybeScheduleAutoRequest = useCallback(() => {
    if (autoRequestTimer.current) { clearTimeout(autoRequestTimer.current); autoRequestTimer.current = null; }
    if (!settingsRef.current.autoRequest) return;
    if (stateRef.current !== "IDLE") return;
    const delay = nextRideDelayMs();
    autoRequestTimer.current = window.setTimeout(() => {
      if (stateRef.current !== "IDLE") {
        // busy -> drop
        addLog({ time: nowTime(), transcript: "(auto)", confidence: 0, intent: "request", action: "request dropped (busy)" });
        return;
      }
      const ride = randomRide();
      // stop idle listening before offering
      stopListen();
      offerRide(ride);
    }, delay);
  }, [stopListen, offerRide, addLog]);

  // ---- Language change ----
  const changeLanguage = useCallback((code: LangCode, after?: () => void) => {
    setLang(code);
    langRef.current = code;
    saveLang(code);
    const T = t(code);
    const { missing } = getVoiceMissingNoticeFlag(code);
    setVoiceMissing(missing);
    stopListen();
    setVisual("speaking");
    setCaption(T.languageSet);
    speak(T.languageSet, { lang: code }).then(() => {
      setTimeout(() => {
        after?.();
      }, 300);
    });
  }, [stopListen]);

  // ---- Public actions ----
  const begin = useCallback(() => {
    unlockAudio();
    refreshVoices();
    const saved = loadLang();
    if (saved) {
      setLang(saved);
      langRef.current = saved;
      setHasLang(true);
      hasLangRef.current = true;
      const { missing } = getVoiceMissingNoticeFlag(saved);
      setVoiceMissing(missing);
      setState("SETUP");
      // speak welcome then go to idle? No - need start duty
      const T = t(saved);
      setVisual("speaking");
      setCaption(T.welcome);
      speak(T.welcome, { lang: saved }).then(() => {
        setTimeout(() => {
          // wait for start duty
          setState("SETUP");
          setVisual("idle");
          setCaption(T.dutyStarted);
          // actually prompt to start duty
          speakThenIdleSetup();
        }, 300);
      });
    } else {
      setState("SETUP");
      // speak Hindi+English welcome line
      setVisual("speaking");
      const line = "Namaste. Apni bhasha chuniye. Choose your language.";
      setCaption(line);
      speak(line, { lang: "hi" }).then(() => {
        setTimeout(() => {
          setVisual("idle");
          // start listening for language name
          listenForLanguage();
        }, 300);
      });
    }
  }, []);

  const speakThenIdleSetup = useCallback(() => {
    // after welcome, wait for start duty voice
    if (!listener.current) return;
    setVisual("listening");
    const locale = LANGUAGES.find((l) => l.code === langRef.current)?.locale ?? "en-IN";
    listener.current.setLocale(locale);
    listener.current.start(
      (res) => onRecognition(res, handleSetupIntent),
      (err) => onRecognitionError(err),
    );
  }, [onRecognition, onRecognitionError]);

  const handleSetupIntent = useCallback((det: DetectedIntent) => {
    const T = t(langRef.current);
    if (det.intent === "START_DUTY") {
      startDuty();
      return;
    }
    if (det.intent === "LANGUAGE_SWITCH" && det.languageCode) {
      changeLanguage(det.languageCode, () => speakThenIdleSetup());
      return;
    }
    if (det.intent === "LANGUAGE_NAME" && det.languageCode) {
      changeLanguage(det.languageCode, () => speakThenIdleSetup());
      return;
    }
    if (det.intent === "STOP_DUTY") {
      stopDuty();
      return;
    }
    // ignore noise
  }, [changeLanguage]);

  const listenForLanguage = useCallback(() => {
    if (!listener.current) return;
    setVisual("listening");
    const locale = "en-IN"; // listen broadly
    listener.current.setLocale(locale);
    listener.current.start(
      (res) => onRecognition(res, handleLanguageSetupIntent),
      (err) => onRecognitionError(err),
    );
  }, [onRecognition, onRecognitionError]);

  const handleLanguageSetupIntent = useCallback((det: DetectedIntent) => {
    if ((det.intent === "LANGUAGE_NAME" || det.intent === "LANGUAGE_SWITCH") && det.languageCode) {
      changeLanguage(det.languageCode, () => {
        // then listen for start duty
        speakThenIdleSetup();
      });
      return;
    }
    if (det.intent === "START_DUTY") {
      startDuty();
      return;
    }
    // ignore
  }, [changeLanguage]);

  const startDuty = useCallback(() => {
    const T = t(langRef.current);
    stopListen();
    setHasLang(true);
    hasLangRef.current = true;
    setState("IDLE");
    setVisual("speaking");
    setCaption(T.dutyStarted);
    speak(T.dutyStarted, { lang: langRef.current }).then(() => {
      setTimeout(() => {
        setVisual("idle");
        setCaption("");
        // start idle listening + schedule auto request
        listenIdle();
        maybeScheduleAutoRequest();
      }, 300);
    });
  }, [stopListen, listenIdle, maybeScheduleAutoRequest]);

  const stopDuty = useCallback(() => {
    const T = t(langRef.current);
    stopAll();
    const wasOnDuty = stateRef.current !== "GATE" && stateRef.current !== "SETUP";
    setState("SETUP");
    setVisual("speaking");
    setCaption(T.dutyStopped);
    setCurrentRide(null);
    rideRef.current = null;
    if (wasOnDuty) {
      speak(T.dutyStopped, { lang: langRef.current }).then(() => {
        setTimeout(() => {
          setVisual("idle");
          setCaption("");
          speakThenIdleSetup();
        }, 300);
      });
    } else {
      setVisual("idle");
      setCaption("");
    }
  }, [stopAll, speakThenIdleSetup]);

  // ---- Manual triggers ----
  const triggerRideNow = useCallback(() => {
    if (stateRef.current !== "IDLE") {
      addLog({ time: nowTime(), transcript: "(manual)", confidence: 0, intent: "request", action: "request dropped (busy)" });
      return;
    }
    stopListen();
    if (autoRequestTimer.current) { clearTimeout(autoRequestTimer.current); autoRequestTimer.current = null; }
    const ride = randomRide();
    offerRide(ride);
  }, [stopListen, offerRide, addLog]);

  const selectLanguage = useCallback((code: LangCode) => {
    changeLanguage(code, () => speakThenIdleSetup());
  }, [changeLanguage]);

  const bigAccept = useCallback(() => {
    if (weakAcceptPending.current) { weakAcceptPending.current = false; }
    acceptRide();
  }, [acceptRide]);

  const bigSkip = useCallback(() => {
    weakAcceptPending.current = false;
    skipRide();
  }, [skipRide]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      settingsRef.current = next;
      // if alwaysListeningIdle toggled
      if (patch.alwaysListeningIdle !== undefined) {
        if (patch.alwaysListeningIdle && stateRef.current === "IDLE") {
          listenIdle();
        } else if (!patch.alwaysListeningIdle && stateRef.current === "IDLE") {
          stopListen();
          setVisual("idle");
        }
      }
      if (patch.autoRequest !== undefined) {
        if (patch.autoRequest && stateRef.current === "IDLE") {
          maybeScheduleAutoRequest();
        } else if (!patch.autoRequest) {
          if (autoRequestTimer.current) { clearTimeout(autoRequestTimer.current); autoRequestTimer.current = null; }
        }
      }
      return next;
    });
  }, [listenIdle, stopListen, maybeScheduleAutoRequest]);

  const switchLanguageFromPanel = useCallback((code: LangCode) => {
    const st = stateRef.current;
    changeLanguage(code, () => {
      if (st === "IDLE") listenIdle();
      else if (st === "SETUP") speakThenIdleSetup();
    });
  }, [changeLanguage, listenIdle, speakThenIdleSetup]);

  // ---- cleanup on unmount ----
  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeaking();
      listener.current?.cancel();
    };
  }, [clearTimers]);

  // detect voice missing on voices changed
  useEffect(() => {
    if (!isSpeechSupported()) return;
    const handler = () => {
      refreshVoices();
      const { missing } = getVoiceMissingNoticeFlag(langRef.current);
      setVoiceMissing(missing);
    };
    window.speechSynthesis.addEventListener?.("voiceschanged", handler);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", handler);
    };
  }, []);

  return {
    state,
    visual,
    lang,
    hasLang,
    caption,
    currentRide,
    earnings,
    countdown,
    countdownMax,
    showBigButtons,
    voiceMissing,
    errorMsg,
    log,
    settings,
    calling,
    supported: supportingRef.current,
    begin,
    selectLanguage,
    startDuty,
    stopDuty,
    triggerRideNow,
    bigAccept,
    bigSkip,
    updateSettings,
    switchLanguageFromPanel,
  };
}

function getVoiceMissingNoticeFlag(lang: LangCode): { missing: boolean } {
  try {
    const voices = window.speechSynthesis?.getVoices?.() ?? [];
    if (!voices.length) return { missing: true };
    const locale = LANGUAGES.find((l) => l.code === lang)?.locale ?? "en-IN";
    const exact = voices.some((v) => v.lang === locale);
    const prefix = voices.some((v) => v.lang?.toLowerCase().startsWith(locale.split("-")[0].toLowerCase()));
    return { missing: !exact && !prefix };
  } catch {
    return { missing: true };
  }
}

function actionForIntent(det: DetectedIntent): string {
  if (det.intent === "NOISE") return "ignored";
  if (det.intent === "ACCEPT") return "accept";
  if (det.intent === "REJECT") return "skip";
  if (det.intent === "REPEAT") return "repeat";
  if (det.intent === "DETAILS") return "details";
  if (det.intent === "START_TRIP") return "start trip";
  if (det.intent === "END_TRIP") return "end trip";
  if (det.intent === "CALL_CUSTOMER") return "call";
  if (det.intent === "EARNINGS") return "earnings";
  if (det.intent === "CANCEL_RIDE") return "cancel";
  if (det.intent === "STOP_DUTY") return "stop duty";
  if (det.intent === "START_DUTY") return "start duty";
  if (det.intent === "LANGUAGE_SWITCH" || det.intent === "LANGUAGE_NAME") return "language";
  return "ignored";
}

function garble(s: string): string {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  const words = s.split(" ");
  return words
    .map((w) =>
      w
        .split("")
        .map((c) => (Math.random() > 0.5 ? chars[Math.floor(Math.random() * chars.length)] : c))
        .join("")
    )
    .join(" ");
}
