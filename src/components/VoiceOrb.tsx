import { Mic, MicOff, Pause, Play, RotateCcw, ShieldAlert, Square, Volume2, VolumeX } from 'lucide-react';
import type { MicPermissionState } from '../hooks/useVoiceEngine';
import type { Language, VoiceState } from '../types';

interface VoiceOrbProps {
  voiceState: VoiceState;
  isListening: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  language: Language;
  waveformLevels: number[];
  interimTranscript?: string;
  errorMessage?: string | null;
  micPermissionStatus?: MicPermissionState;
  isTestingMic?: boolean;
  onStartListen: () => void;
  onStopListen: () => void;
  onPauseToggle: () => void;
  onStopSpeaking: () => void;
  onRepeat: () => void;
  onOpenMicCheck?: () => void;
  canRepeat: boolean;
  compact?: boolean;
}

const STATE_LABELS: Record<VoiceState, { en: string; te: string }> = {
  idle: { en: 'Ready — Tap mic to speak', te: 'సిద్ధం — మాట్లాడటానికి మైక్ నొక్కండి' },
  listening: { en: 'Listening now', te: 'వింటోంది...' },
  understanding: { en: 'Understanding your voice', te: 'మీ మాటను అర్థం చేసుకుంటోంది' },
  processing: { en: 'AI agents working', te: 'AI ఏజెంట్లు పనిచేస్తున్నాయి' },
  speaking: { en: 'Speaking response', te: 'సమాధానం చెప్తోంది' },
  completed: { en: 'Done — Tap mic for next question', te: 'పూర్తయింది — తదుపరి ప్రశ్నకు మైక్ నొక్కండి' },
  error: { en: 'Action needed — Tap retry', te: 'సమస్య వచ్చింది — మళ్లీ ప్రయత్నించండి' },
};

export function VoiceOrb({
  voiceState,
  isListening,
  isSpeaking,
  isPaused,
  language,
  waveformLevels,
  interimTranscript,
  errorMessage,
  micPermissionStatus,
  isTestingMic = false,
  onStartListen,
  onStopListen,
  onPauseToggle,
  onStopSpeaking,
  onRepeat,
  onOpenMicCheck,
  canRepeat,
  compact = false,
}: VoiceOrbProps) {
  const isActive =
    isListening || isSpeaking || isTestingMic || voiceState === 'processing' || voiceState === 'understanding';
  const label = isTestingMic
    ? language === 'te'
      ? 'మైక్రోఫోన్ పరీక్షిస్తోంది — మాట్లాడండి'
      : 'Testing mic level — speak now'
    : STATE_LABELS[voiceState]?.[language] || STATE_LABELS.idle[language];

  const handlePrimaryClick = () => {
    if (isListening) {
      onStopListen();
    } else if (isSpeaking) {
      onStopSpeaking();
    } else {
      onStartListen();
    }
  };

  return (
    <div className={`flex flex-col items-center ${compact ? 'gap-3' : 'gap-5'}`}>
      {/* Animated Microphone Button */}
      <div className="relative flex items-center justify-center">
        {(isListening || isSpeaking || isTestingMic) && (
          <>
            <span
              className={`absolute rounded-full pointer-events-none voice-ring-animate ${
                compact ? 'w-20 h-20' : 'w-28 h-28'
              } ${isListening || isTestingMic ? 'bg-[#16a34a]/25' : 'bg-[#eab308]/30'}`}
            />
            <span
              className={`absolute rounded-full pointer-events-none voice-ring-animate-delayed ${
                compact ? 'w-20 h-20' : 'w-28 h-28'
              } ${isListening || isTestingMic ? 'bg-[#14532d]/20' : 'bg-[#ca8a04]/25'}`}
            />
          </>
        )}

        <button
          type="button"
          onClick={handlePrimaryClick}
          aria-label={isListening ? 'Stop listening' : isSpeaking ? 'Stop speaking' : 'Start speaking'}
          className={`relative z-10 flex items-center justify-center rounded-full shadow-lg transition-transform duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fde047] cursor-pointer ${
            compact ? 'w-20 h-20' : 'w-28 h-28'
          } ${
            isListening || isTestingMic
              ? 'bg-[#15803d] text-white ring-4 ring-[#bbf7d0]'
              : isSpeaking
                ? 'bg-[#a16207] text-white ring-4 ring-[#fef08a]'
                : voiceState === 'error' || micPermissionStatus === 'denied'
                  ? 'bg-[#991b1b] text-white ring-4 ring-[#fecaca]'
                  : voiceState === 'processing' || voiceState === 'understanding'
                    ? 'bg-[#113b22] text-[#fef08a] ring-4 ring-[#d1edd6]'
                    : 'bg-[#14532d] text-white hover:bg-[#166534] ring-4 ring-[#e7f6ea]'
          }`}
        >
          {isListening ? (
            <Square className={compact ? 'w-7 h-7 fill-current' : 'w-9 h-9 fill-current'} />
          ) : isSpeaking ? (
            <Volume2 className={compact ? 'w-8 h-8' : 'w-11 h-11'} />
          ) : voiceState === 'error' || micPermissionStatus === 'denied' ? (
            <MicOff className={compact ? 'w-7 h-7' : 'w-10 h-10'} />
          ) : (
            <Mic className={compact ? 'w-8 h-8' : 'w-11 h-11'} />
          )}
        </button>
      </div>

      {/* Live Waveform Bars */}
      <div
        className={`flex items-center justify-center gap-1 ${compact ? 'h-8' : 'h-11'}`}
        aria-hidden="true"
      >
        {waveformLevels.map((lvl, idx) => {
          // Use real AnalyserNode heights during explicit mic test, and smooth CSS wave during SpeechRecognition
          const animatedCss = isListening || isSpeaking || voiceState === 'processing';
          const heightPct = isTestingMic ? Math.round(lvl * 100) : isActive ? 68 : 18;
          return (
            <span
              key={idx}
              style={{
                height: `${Math.max(16, heightPct)}%`,
                animationDelay: `${(idx % 6) * 110}ms`,
              }}
              className={`w-1 rounded-full transition-transform duration-100 ${
                animatedCss ? 'voice-wave-bar' : ''
              } ${
                isListening || isTestingMic
                  ? 'bg-[#15803d]'
                  : isSpeaking
                    ? 'bg-[#ca8a04]'
                    : voiceState === 'processing' || voiceState === 'understanding'
                      ? 'bg-[#14532d]'
                      : 'bg-[#c4dcc7]'
              }`}
            />
          );
        })}
      </div>

      {/* Honest State & Live Transcript */}
      <div className="text-center max-w-md px-2">
        <p className={`font-semibold text-[#113b22] ${compact ? 'text-sm' : 'text-base'}`}>
          {label}
        </p>
        {interimTranscript && (
          <p className="mt-1.5 text-sm text-[#166534] bg-[#e7f6ea] px-3 py-1.5 rounded-lg">
            “{interimTranscript}”
          </p>
        )}
        {errorMessage && (
          <p className="mt-1.5 text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] px-3 py-2 rounded-lg">
            {errorMessage}
          </p>
        )}
        {micPermissionStatus === 'denied' && onOpenMicCheck && (
          <button
            type="button"
            onClick={onOpenMicCheck}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fef9c3] border border-[#fde047] text-xs font-semibold text-[#854d0e] hover:bg-[#fef08a] cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{language === 'te' ? 'మైక్ అనుమతిని సరిచేయండి' : 'Fix Microphone Permission'}</span>
          </button>
        )}
      </div>

      {/* Voice Control Row (No Text Inputs) */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onPauseToggle}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#d1edd6] text-[#113b22] hover:bg-[#f4faf5] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          {isPaused || !isListening ? (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>{language === 'te' ? 'ప్రారంభించు' : 'Resume'}</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>{language === 'te' ? 'విరామం' : 'Pause'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onStopSpeaking}
          disabled={!isSpeaking}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#d1edd6] text-[#113b22] hover:bg-[#f4faf5] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <VolumeX className="w-3.5 h-3.5" />
          <span>{language === 'te' ? 'మాట్లాడటం ఆపు' : 'Stop Speaking'}</span>
        </button>

        <button
          type="button"
          onClick={onRepeat}
          disabled={!canRepeat}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#d1edd6] text-[#113b22] hover:bg-[#f4faf5] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{language === 'te' ? 'మళ్లీ చెప్పు' : 'Repeat'}</span>
        </button>
      </div>
    </div>
  );
}
