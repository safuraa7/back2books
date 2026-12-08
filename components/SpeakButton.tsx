"use client";

import { useEffect, useState } from "react";
import { speak, stopSpeaking, ttsAvailable } from "@/lib/speech";

export function SpeakButton({ text, lang = "en", label = "Listen" }: { text: string; lang?: string; label?: string }) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0.95);
  // Speech support can only be detected in the browser. Rendering the button
  // only after mount keeps SSR and hydration identical, then upgrades in place.
  const [supported, setSupported] = useState(false);
  useEffect(() => { setSupported(ttsAvailable()); }, []);
  if (!supported) return null;
  return (
    <span className="inline-flex items-center gap-1">
      <button onClick={() => { if (playing) { stopSpeaking(); setPlaying(false); } else { setPlaying(true); speak(text, lang, { rate: speed, onEnd: () => setPlaying(false) }); } }}
        className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100" aria-label={label}>
        {playing ? "⏹ Stop" : "🔊 " + label}
      </button>
      <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="rounded border border-slate-300 px-1 py-1 text-xs">
        <option value={0.5}>0.5x</option><option value={0.75}>0.75x</option><option value={0.95}>1x</option><option value={1.25}>1.25x</option><option value={1.5}>1.5x</option>
      </select>
    </span>
  );
}
