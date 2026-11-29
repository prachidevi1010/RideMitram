import { LANGUAGES, t } from "@/lib/translations";
import { useDutyMachine } from "@/lib/useDutyMachine";

interface Props {
  machine: ReturnType<typeof useDutyMachine>;
}

export function LanguageSetup({ machine }: Props) {
  const { selectLanguage, startDuty, caption, visual, lang, voiceMissing } = machine;
  const T = t(lang);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 px-5 py-6">
      <div className="flex-1 flex flex-col items-center justify-center gap-6 max-w-md mx-auto w-full">
        <div className="text-center">
          <h2 className="text-2xl font-bold">Namaste</h2>
          <p className="text-base text-slate-600 mt-1">Apni bhasha chuniye. Choose your language.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 w-full">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => selectLanguage(l.code)}
              className={`min-h-[64px] rounded-xl border-2 font-semibold text-lg transition-all ${
                lang === l.code
                  ? "border-amber-500 bg-amber-50 text-slate-900"
                  : "border-slate-200 bg-white text-slate-700 active:scale-[0.98]"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {voiceMissing && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center">
            {T.voiceMissing}
          </p>
        )}

        {caption && (
          <div className="w-full text-center min-h-[48px] text-base text-slate-700 bg-slate-50 rounded-xl px-4 py-3">
            {caption}
          </div>
        )}

        <StatusDot visual={visual} />

        <button
          onClick={startDuty}
          className="w-full min-h-[72px] rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 text-white font-bold text-xl shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-transform"
        >
          Start Duty
        </button>
        <p className="text-xs text-slate-500 text-center">
          You can also say "Hindi", "English", or "Start duty".
        </p>
      </div>
    </div>
  );
}

function StatusDot({ visual }: { visual: string }) {
  const color =
    visual === "listening" ? "bg-emerald-500" :
    visual === "speaking" ? "bg-blue-500" :
    visual === "error" ? "bg-red-500" :
    visual === "accepted" ? "bg-emerald-600" :
    "bg-slate-400";
  const label =
    visual === "listening" ? "Listening" :
    visual === "speaking" ? "Speaking" :
    visual === "error" ? "Error" :
    visual === "accepted" ? "Accepted" :
    "Waiting";
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`w-12 h-12 rounded-full ${color} ${visual === "listening" ? "animate-pulse" : ""}`} />
      <span className="text-xs text-slate-500">{label}</span>
    </div>
  );
}
