import { useState } from "react";
import {
  Mic, MapPin, Navigation, Phone, Banknote, ChevronDown, ChevronUp,
  Volume2, Radio, Ear, Globe, Zap, X, Car, Bike, Truck,
} from "lucide-react";
import { useDutyMachine } from "@/lib/useDutyMachine";
import { t, LANGUAGES } from "@/lib/translations";
import { Ride, VEHICLE_LABELS, Vehicle } from "@/lib/rides";

interface Props {
  machine: ReturnType<typeof useDutyMachine>;
}

export function DutyScreen({ machine }: Props) {
  const {
    state, visual, lang, caption, currentRide, earnings, countdown, countdownMax,
    showBigButtons, voiceMissing, log, settings, calling, triggerRideNow, stopDuty,
    bigAccept, bigSkip, updateSettings, switchLanguageFromPanel,
  } = machine;
  const T = t(lang);
  const [panelOpen, setPanelOpen] = useState(false);

  const statusLabel =
    visual === "listening" ? "Listening" :
    visual === "speaking" ? "Speaking" :
    visual === "error" ? "Didn't catch that" :
    state === "ACCEPTED" || state === "TRIP_STARTED" ? "On trip" :
    "Waiting for rides";

  const ringColor =
    visual === "listening" ? "#10b981" :
    visual === "speaking" ? "#3b82f6" :
    visual === "error" ? "#ef4444" :
    state === "ACCEPTED" || state === "TRIP_STARTED" ? "#059669" :
    "#9ca3af";

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Top earnings bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
            <Banknote className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 leading-none">Today's earnings</p>
            <p className="text-base font-bold leading-tight">₹{earnings}</p>
          </div>
        </div>
        <button
          onClick={stopDuty}
          className="min-h-[44px] px-4 rounded-lg bg-red-50 text-red-600 font-semibold text-sm active:scale-95 transition-transform"
        >
          Stop Duty
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center px-4 py-4 gap-4">
        {/* Status circle with countdown ring */}
        <StatusCircle
          visual={visual}
          label={statusLabel}
          ringColor={ringColor}
          countdown={countdown}
          countdownMax={countdownMax}
          showRing={state === "AWAITING_RESPONSE" || state === "CONFIRMING_TRIP"}
        />

        {/* Caption */}
        <div className="w-full min-h-[72px] rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3 text-center">
          <p className="text-[18px] leading-snug text-slate-800 font-medium">
            {caption || statusLabel}
          </p>
        </div>

        {voiceMissing && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center w-full">
            {T.voiceMissing}
          </p>
        )}

        {/* Ride card */}
        {currentRide && (state === "OFFERING" || state === "AWAITING_RESPONSE" || state === "CONFIRMING_ACCEPT" || state === "ACCEPTED" || state === "CONFIRMING_TRIP") && (
          <RideCard ride={currentRide} state={state} calling={calling} />
        )}

        {/* Big buttons fallback */}
        {showBigButtons && (
          <div className="w-full flex flex-col gap-3">
            <button
              onClick={bigAccept}
              className="w-full min-h-[96px] rounded-2xl bg-emerald-500 text-white font-bold text-2xl shadow-lg active:scale-[0.98] transition-transform"
            >
              ACCEPT
            </button>
            <button
              onClick={bigSkip}
              className="w-full min-h-[96px] rounded-2xl bg-red-500 text-white font-bold text-2xl shadow-lg active:scale-[0.98] transition-transform"
            >
              SKIP
            </button>
          </div>
        )}

        {/* Action buttons */}
        {!showBigButtons && (
          <div className="w-full flex flex-col gap-3 mt-2">
            <button
              onClick={triggerRideNow}
              disabled={state !== "IDLE"}
              className="w-full min-h-[64px] rounded-2xl bg-slate-900 text-white font-semibold text-base disabled:opacity-40 active:scale-[0.98] transition-transform"
            >
              Demo: trigger ride now
            </button>
          </div>
        )}

        {/* Demo panel */}
        <div className="w-full mt-2 border border-slate-200 rounded-2xl overflow-hidden">
          <button
            onClick={() => setPanelOpen((v) => !v)}
            className="w-full min-h-[52px] px-4 flex items-center justify-between bg-slate-50 text-slate-700 font-semibold text-sm"
          >
            <span className="flex items-center gap-2"><Radio className="w-4 h-4" /> Demo panel</span>
            {panelOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {panelOpen && (
            <div className="p-4 flex flex-col gap-4">
              <Toggle
                label="Noise test"
                icon={<Radio className="w-4 h-4" />}
                value={settings.noiseTest}
                onChange={(v) => updateSettings({ noiseTest: v })}
              />
              <Toggle
                label="Always listening when idle"
                icon={<Ear className="w-4 h-4" />}
                value={settings.alwaysListeningIdle}
                onChange={(v) => updateSettings({ alwaysListeningIdle: v })}
              />
              <Toggle
                label="Auto ride request"
                icon={<Zap className="w-4 h-4" />}
                value={settings.autoRequest}
                onChange={(v) => updateSettings({ autoRequest: v })}
              />
              <div>
                <p className="text-xs text-slate-500 mb-2 flex items-center gap-1"><Globe className="w-4 h-4" /> Language</p>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => switchLanguageFromPanel(l.code)}
                      className={`min-h-[44px] rounded-lg border text-sm font-medium ${
                        lang === l.code ? "border-amber-500 bg-amber-50" : "border-slate-200"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-2 flex items-center gap-1"><Volume2 className="w-4 h-4" /> Voice log</p>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  {log.length === 0 && (
                    <p className="text-xs text-slate-400 px-3 py-4 text-center">No voice events yet</p>
                  )}
                  {log.map((e, i) => (
                    <div key={i} className="px-3 py-2 border-b border-slate-100 last:border-0 text-xs">
                      <div className="flex justify-between text-slate-500">
                        <span>{e.time}</span>
                        <span>conf {e.confidence.toFixed(2)} · {e.intent}</span>
                      </div>
                      <p className="text-slate-800 mt-0.5">"{e.transcript}"</p>
                      <p className="text-slate-500 mt-0.5">→ {e.action}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 text-center">
        <p className="text-xs text-slate-500">Demo mode: no real rides are booked.</p>
      </div>
    </div>
  );
}

function StatusCircle({
  visual, label, ringColor, countdown, countdownMax, showRing,
}: {
  visual: string; label: string; ringColor: string;
  countdown: number; countdownMax: number; showRing: boolean;
}) {
  const size = 200;
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = countdownMax > 0 ? Math.max(0, countdown / countdownMax) : 0;
  const dash = c * pct;

  const fill =
    visual === "listening" ? "bg-emerald-500" :
    visual === "speaking" ? "bg-blue-500" :
    visual === "error" ? "bg-red-500" :
    visual === "accepted" ? "bg-emerald-600" :
    "bg-slate-300";

  return (
    <div className="relative flex flex-col items-center" style={{ width: size, height: size + 28 }}>
      <div className="relative" style={{ width: size, height: size }}>
        {showRing && (
          <svg className="absolute inset-0 -rotate-90" width={size} height={size}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={stroke} />
            <circle
              cx={size / 2} cy={size / 2} r={r} fill="none" stroke={ringColor} strokeWidth={stroke}
              strokeDasharray={`${dash} ${c - dash}`} strokeLinecap="round"
              style={{ transition: "stroke-dasharray 0.1s linear" }}
            />
          </svg>
        )}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={`rounded-full ${fill} ${visual === "listening" ? "animate-pulse" : ""}`}
            style={{ width: size - 60, height: size - 60 }} />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <Mic className="w-10 h-10 text-white" />
        </div>
        {showRing && (
          <div className="absolute inset-0 flex items-end justify-center pb-2">
            <span className="text-sm font-bold text-slate-700 bg-white/80 px-2 rounded">
              {Math.ceil(countdown)}s
            </span>
          </div>
        )}
      </div>
      <span className="mt-2 text-sm font-semibold text-slate-600">{label}</span>
    </div>
  );
}

function RideCard({ ride, state, calling }: { ride: Ride; state: string; calling: boolean }) {
  const Icon = ride.vehicle === "bike" ? Bike : ride.vehicle === "auto" ? Truck : Car;
  return (
    <div className="w-full rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5" />
          <span className="font-semibold">{VEHICLE_LABELS[ride.vehicle as Vehicle]}</span>
        </div>
        <span className="text-lg font-bold">₹{ride.fare}</span>
      </div>
      <div className="px-4 py-3 flex flex-col gap-2">
        <div className="flex items-start gap-2">
          <div className="flex flex-col items-center pt-1">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <div className="w-0.5 h-6 bg-slate-200" />
            <MapPin className="w-3.5 h-3.5 text-red-500" />
          </div>
          <div className="flex-1 flex flex-col">
            <div>
              <p className="text-[11px] text-slate-500">Pickup</p>
              <p className="text-sm font-semibold">{ride.pickup}</p>
            </div>
            <div className="mt-2">
              <p className="text-[11px] text-slate-500">Drop</p>
              <p className="text-sm font-semibold">{ride.drop}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="px-4 py-3 grid grid-cols-3 gap-2 border-t border-slate-100">
        <Stat label="Distance" value={`${ride.km} km`} />
        <Stat label="Pickup ETA" value={`${ride.eta} min`} />
        <Stat label="Fare" value={`₹${ride.fare}`} />
      </div>

      {(state === "ACCEPTED" || state === "CONFIRMING_TRIP" || state === "TRIP_STARTED") && (
        <div className="px-4 pb-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2">
            <Navigation className="w-4 h-4 text-emerald-600" />
            <span className="text-xs text-emerald-800">
              Mock map — navigating to <b>{ride.pickup}</b>
            </span>
          </div>
          {calling && (
            <div className="mt-2 rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-center gap-2">
              <Phone className="w-4 h-4 text-blue-600" />
              <span className="text-xs text-blue-800">Calling customer (demo)</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-sm font-bold">{value}</p>
    </div>
  );
}

function Toggle({
  label, icon, value, onChange,
}: { label: string; icon: React.ReactNode; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between min-h-[44px]">
      <span className="text-sm text-slate-700 flex items-center gap-2">{icon} {label}</span>
      <button
        onClick={() => onChange(!value)}
        className={`w-12 h-7 rounded-full transition-colors relative ${value ? "bg-emerald-500" : "bg-slate-300"}`}
      >
        <span
          className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${value ? "left-[22px]" : "left-0.5"}`}
        />
      </button>
    </div>
  );
}
