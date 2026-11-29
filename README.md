# RideMitram — Voice-First Ride Dispatch Assistant

**Bolo, aur ride lo.** A voice-first ride-dispatch assistant demo for Indian cab, auto and bike-taxi drivers. A driver hears a ride request and accepts or rejects it by speaking — without touching or looking at the screen. All rides are simulated; no real bookings happen.

> Demo only. No backend, no database, no login, no paid APIs. Everything runs in the browser using the Web Speech API.

---

## Browser requirements

- **Google Chrome** is required — on an **Android phone** or on **desktop Chrome**.
- Speech recognition (`webkitSpeechRecognition`) and speech synthesis (`speechSynthesis`) are Chrome-supported APIs.
- **Internet connection is required** — Chrome's speech recognition sends audio to Google servers for transcription.
- Microphone access must be allowed. The app never speaks or listens until you tap "Tap to begin" (browsers block audio/mic until a user gesture).
- If opened in a non-supported browser, the app shows: *"Please open this page in Chrome on an Android phone or on desktop Chrome."*

Open the deployed URL directly in Chrome (microphone access does not work inside editor previews).

---

## How to use

1. Open the app in Chrome.
2. Tap **Tap to begin** — this unlocks audio and the microphone.
3. If no saved language, the app asks (in Hindi + English) to choose a language. Tap a language button **or say** the language name (e.g. "Hindi", "English", "Tamil").
4. Say **"Start duty"** (or tap **Start Duty**).
5. The app is now on duty. Every 20–40 seconds (when idle) a simulated ride request arrives: a short two-note alert tone plays, then the request is spoken aloud.
6. A 7-second response window opens with a countdown ring. Say **accept** or **skip**.
7. After accepting, say **"start trip"**, then **"end trip"** (each confirmed by voice) to add the fare to today's earnings.
8. Say **"stop duty"** (or tap **Stop Duty**) to return to the start screen.

---

## Voice commands (all languages)

The intent engine matches the **combined dictionary of all languages** regardless of the selected locale — so a Tamil-locale driver saying "yes accept pannunga" and a Hindi-locale driver saying "haan accept kar do" both work. Native script and Roman transliteration are both accepted.

### Accept a ride (strong)
- Hindi: हाँ, हां, ठीक है, ले लो, स्वीकार, होय
- English: yes, accept, ok (weak), okay (weak)
- Tamil: ஆமாம், ஆம், சரி
- Telugu: అవును, ఓకే
- Bengali: হ্যাঁ, হ্যা
- Marathi: होय, ठीक
- Hinglish: haan, haanji, han, theek hai, le lo, kar do

### Reject / skip a ride
- Hindi: नहीं, नही, मत, स्किप
- English: no, skip, cancel
- Tamil: இல்லை, வேண்டாம்
- Telugu: వద్దు, లేదు
- Bengali: না
- Marathi: नको
- Hinglish: nahi, nahin, nai, mat

### Repeat the request
- repeat, again, dobara, phir se, दोबारा, फिर से, மறுபடி, మళ్ళీ
- Maximum 2 repeats; on the third the app says "Please say accept or skip."

### Hear details again
- details, kitna door, kitni door, fare kitna, कितना दूर, विवरण

### Trip commands (after accepting)
- **Start trip**: start trip, शुरू, தொடங்கு, మొదలు → confirmed
- **End trip**: end trip, खत्म, முடி, ముగించు → confirmed, adds fare to earnings
- **Call customer**: call, कॉल → confirmed, shows "Calling customer (demo)"
- **Today's earnings**: earnings, kamai, कमाई, aaj ki kamai
- **Cancel ride**: cancel, रद्द → confirmed, returns to idle

### Duty & language
- **Start duty**: start duty, duty shuru karo, ड्यूटी शुरू करो
- **Stop duty**: stop duty, band karo, बंद, நிறுத்து
- **Switch language** (in idle): "Switch to Tamil", "Tamil mein bolo", "Language change karo", or just say a language name.

---

## Testing noise and mixed-language behaviour

### Noise test
Open the **Demo panel** (collapsible at the bottom of the duty screen) and toggle **Noise test** ON. Every recognition result is then replaced by a simulated one with confidence 0.3 and a garbled transcript, so you can see the fallback flow:

1. First failed attempt → app says "Didn't catch that. Please say yes or no." and listens again.
2. Second failed attempt → app says "Please tap the big button" and shows two huge **ACCEPT** (green) and **SKIP** (red) buttons. The 7-second timer pauses; a 20-second total limit applies before auto-skip.
3. The app never auto-accepts on noise.

### Mixed-language test
With the locale set to English, say **"yes accept pannunga"** — it still matches ACCEPT because the dictionary spans all languages. With the locale set to Hindi, say **"haan bhai accept kar do"** — filler words like "bhai" are stripped and ACCEPT is detected.

### Low-confidence weak-accept
Say a weak accept word like "ok" or "ji" alone — the app asks "Sure you want to accept?" and requires a clear strong "yes". A reject word cancels it.

### No response
Stay silent during the 7-second window — the app says "No answer, ride skipped." It **never auto-accepts**.

---

## Demo panel

- **Noise test** toggle — simulates low-confidence garbled input.
- **Always listening when idle** toggle (default ON) — keeps the mic listening in idle for language switch, stop duty, and earnings.
- **Auto ride request** toggle (default ON) — generates a ride every 20–40 seconds while idle. Requests arriving while the app is busy are dropped and logged as "request dropped (busy)".
- **Language switcher** — change the spoken language instantly.
- **Voice log** — last 8 entries: time, transcript, confidence, detected intent, action taken.

---

## Architecture

All code is in `src/`:

| File | Purpose |
|------|---------|
| `lib/translations.ts` | All spoken/displayed strings for 6 languages (hi, en, ta, te, bn, mr). Add a language by adding one object + one locale code. |
| `lib/intents.ts` | Keyword dictionary (all languages combined), normalisation (Indic digits, Hindi number words, filler stripping), Levenshtein fuzzy matching, intent detection. |
| `lib/rides.ts` | The 15 mock routes + random generator + 20–40s delay. |
| `lib/speech.ts` | `speak()` (Promise wrapping onend + safety timeout), `ListenerController` (auto-restart recognition), alert tone (Web Audio), voice selection with fallback. |
| `lib/useDutyMachine.ts` | The state-machine hook: GATE → SETUP → IDLE → OFFERING → AWAITING_RESPONSE → CONFIRMING_ACCEPT → ACCEPTED → TRIP_STARTED → TRIP_ENDED → IDLE. |
| `components/GateScreen.tsx` | Logo + Tap to begin. |
| `components/LanguageSetup.tsx` | Language selection + Start Duty. |
| `components/DutyScreen.tsx` | Status circle, countdown ring, caption, ride card, big buttons, demo panel, voice log. |

### Key rules respected
- Speech recognition and synthesis **never run at the same time**: stop listening → speak → wait for speech end → wait 300 ms → start listening.
- `speak()` resolves on `onend` **or** a safety timeout of `text length × 80 ms + 2000 ms` (Chrome's `onend` is unreliable).
- Recognition: `continuous=false`, `interimResults=false`, `maxAlternatives=3`, locale set to the selected language. All 3 alternatives are checked; best match wins.
- Confidence 0 / undefined is treated as "unknown" — keyword-match strength is used instead.
- Chrome stops recognition on silence; `ListenerController` auto-restarts while the app expects speech and stops cleanly otherwise.
- Error handling for `no-speech`, `aborted`, `audio-capture`, `not-allowed` (→ mic blocked message), `network` (→ internet required message).
- Voice selection prefers an exact locale match (hi-IN, en-IN, ta-IN, te-IN, bn-IN, mr-IN), falls back to en-IN, then default. If missing, a notice is shown and captions still display.
- `localStorage` persists the chosen language and today's earnings.
- Screen Wake Lock API is attempted (try/catch) to keep the screen on during duty.
- On leaving any state, timers are cleared, speech is stopped, recognition is stopped.

---

## Known limits

- This is a **demo with simulated rides only** — no real rides are booked, no real navigation, no real calls.
- Speech recognition quality depends on Chrome and the device microphone; background noise can cause misses (use Noise test to see fallbacks).
- Indic-language voices may not be installed on all devices; captions are always shown and the app still works via recognition.
- Tamil, Telugu, Bengali and Marathi translations are marked `// TODO: review by native speaker`.
- Wake Lock is best-effort and may not work on all browsers.
