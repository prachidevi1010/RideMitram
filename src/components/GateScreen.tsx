import { Mic } from "lucide-react";

export function GateScreen({ onBegin }: { onBegin: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white px-6">
      <div className="flex flex-col items-center gap-6 max-w-sm w-full">
        <div className="flex items-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/30">
            <Mic className="w-7 h-7 text-slate-900" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">RideMitram</h1>
        </div>
        <p className="text-lg text-slate-300 text-center font-medium">Bolo, aur ride lo</p>
        <p className="text-sm text-slate-400 text-center">Speak, and take the ride</p>

        <button
          onClick={onBegin}
          className="mt-8 w-full max-w-xs min-h-[72px] rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-900 font-bold text-xl shadow-xl shadow-orange-500/20 active:scale-[0.98] transition-transform"
        >
          Tap to begin
        </button>
        <p className="text-xs text-slate-500 text-center mt-2">
          Microphone and voice work only after you tap.
        </p>
      </div>
    </div>
  );
}
