'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, Mic, X } from 'lucide-react';

type Props = {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
};

export function SearchBar({ value, onChange, placeholder = 'Search…' }: Props) {
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    setVoiceSupported(
      typeof window !== 'undefined' &&
        ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
    );
  }, []);

  function startListening() {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: typeof window.SpeechRecognition; webkitSpeechRecognition?: typeof window.SpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: typeof window.SpeechRecognition }).webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onresult = (e: SpeechRecognitionEvent) => {
      const transcript = Array.from(e.results)
        .map((r: SpeechRecognitionResult) => r[0].transcript)
        .join('');
      onChange(transcript);
    };

    rec.start();
    recognitionRef.current = rec;
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setIsListening(false);
  }

  return (
    <div className="flex items-center gap-2 bg-white/95 backdrop-blur rounded-2xl px-4 py-3 shadow-lg border border-white/50">
      <Search className="w-4 h-4 text-stone-400 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 bg-transparent text-sm text-stone-900 placeholder:text-stone-400 outline-none"
      />
      {value && (
        <button onClick={() => onChange('')} className="text-stone-400 hover:text-stone-600">
          <X className="w-4 h-4" />
        </button>
      )}
      {voiceSupported && (
        <button
          onMouseDown={startListening}
          onMouseUp={stopListening}
          onTouchStart={startListening}
          onTouchEnd={stopListening}
          className={`shrink-0 transition-colors ${
            isListening ? 'text-red-500 animate-pulse' : 'text-stone-400 hover:text-stone-600'
          }`}
          title={isListening ? 'Listening…' : 'Voice search'}
        >
          <Mic className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
