import { useEffect, useState } from "react";
import { Mic, AlertTriangle } from "lucide-react";
import { useDutyMachine } from "@/lib/useDutyMachine";
import { isRecognitionSupported, isSpeechSupported } from "@/lib/speech";
import { GateScreen } from "@/components/GateScreen";
import { LanguageSetup } from "@/components/LanguageSetup";
import { DutyScreen } from "@/components/DutyScreen";

function App() {
  const machine = useDutyMachine();
  const supported = isRecognitionSupported() && isSpeechSupported();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setChecked(true);
  }, []);

  if (!checked) return null;

  if (!supported) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white px-6">
        <AlertTriangle className="w-12 h-12 text-amber-400 mb-4" />
        <p className="text-lg text-center max-w-sm">
          Please open this page in Chrome on an Android phone or on desktop Chrome.
        </p>
      </div>
    );
  }

  const { state } = machine;

  if (state === "GATE") {
    return <GateScreen onBegin={machine.begin} />;
  }

  if (state === "SETUP") {
    return <LanguageSetup machine={machine} />;
  }

  return <DutyScreen machine={machine} />;
}

export default App;
