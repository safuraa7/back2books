// Text-to-speech + speech-to-text using browser Web Speech API where available.
// Provider-agnostic; degrades gracefully. Telugu pronunciation via lang=te-IN.

const LANG_TO_SPEECH: Record<string, string> = { en: "en-IN", te: "te-IN", hi: "hi-IN", ur: "ur-IN" };

export function speak(text: string, lang = "en", opts?: { rate?: number; onEnd?: () => void }): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANG_TO_SPEECH[lang] ?? lang;
    u.rate = opts?.rate ?? 0.95;
    if (opts?.onEnd) u.onend = opts.onEnd;
    window.speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}

export function stopSpeaking() { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }

export function ttsAvailable(): boolean { return typeof window !== "undefined" && "speechSynthesis" in window; }

export function sttAvailable(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function listenOnce(lang = "en"): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!sttAvailable()) return reject(new Error("Speech recognition not supported in this browser."));
    const w = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = LANG_TO_SPEECH[lang] ?? lang;
    rec.interimResults = false; rec.maxAlternatives = 1;
    rec.onresult = (e: any) => resolve(e.results[0][0].transcript);
    rec.onerror = (e: any) => reject(new Error(e.error || "speech error"));
    rec.start();
  });
}
