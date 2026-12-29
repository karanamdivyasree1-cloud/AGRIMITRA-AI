import { Mic, RotateCcw, ShieldAlert, Square, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import type { MicPermissionState } from '../hooks/useVoiceEngine';
import type { Language, VoiceState } from '../types';

interface FloatingVoiceDockProps {
  voiceState: VoiceState;
  isListening: boolean;
  isSpeaking: boolean;
  language: Language;
  interimTranscript?: string;
  micPermissionStatus?: MicPermissionState;
  voiceMuted?: boolean;
  onStartListen: () => void;
  onStopListen: () => void;
  onStopSpeaking: () => void;
  onRepeat: () => void;
  onToggleMute?: () => void;
  onOpenMicCheck?: () => void;
  canRepeat: boolean;
  onDemoCommand: (command: string) => void;
}

const QUICK_COMMANDS: Array<{ labelEn: string; labelTe: string; cmd: string }> = [
  { labelEn: 'Open crop doctor', labelTe: 'క్రాప్ డాక్టర్ తెరువు', cmd: 'Open crop doctor' },
  { labelEn: 'Show weather', labelTe: 'వాతావరణం చూపించు', cmd: 'Show weather in Vijayawada' },
  { labelEn: 'Government schemes', labelTe: 'ప్రభుత్వ పథకాలు', cmd: 'Find government schemes' },
  { labelEn: 'Sell tomatoes', labelTe: 'టమాటాలు అమ్ము', cmd: 'Help me sell tomatoes' },
  { labelEn: 'Plan irrigation', labelTe: 'నీటిపారుదల ప్లాన్', cmd: 'Plan irrigation' },
  { labelEn: 'Switch language', labelTe: 'భాష మార్చు', cmd: 'Change language' },
];

export function FloatingVoiceDock({
  voiceState,
  isListening,
  isSpeaking,
  language,
  interimTranscript,
  micPermissionStatus,
  voiceMuted = false,
  onStartListen,
  onStopListen,
  onStopSpeaking,
  onRepeat,
  onToggleMute,
  onOpenMicCheck,
  canRepeat,
  onDemoCommand,
}: FloatingVoiceDockProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="w-[300px] sm:w-[340px] bg-white border border-[#cfe5d2] rounded-2xl shadow-xl p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#e7f6ea]">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#113b22] truncate">
                {language === 'te' ? 'వాయిస్ కమాండ్ సహాయకుడు' : 'Voice Navigation'}
              </p>
              <p className="text-xs text-[#4b6352] capitalize">
                {isListening
                  ? language === 'te'
                    ? 'మైక్రోఫోన్ వింటోంది'
                    : 'Microphone listening'
                  : isSpeaking
                    ? language === 'te'
                      ? 'సమాధానం చెప్తోంది'
                      : 'Speaking reply'
                    : voiceState === 'processing'
                      ? language === 'te'
                        ? 'ఏజెంట్లు ప్రాసెస్ చేస్తున్నాయి'
                        : 'Processing request'
                      : language === 'te'
                        ? 'మైక్రోఫోన్ ఆఫ్‌లో ఉంది'
                        : 'Microphone inactive'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close voice panel"
              className="p-1.5 rounded-lg text-[#4b6352] hover:bg-[#f4faf5] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {micPermissionStatus === 'denied' && onOpenMicCheck && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenMicCheck();
              }}
              className="mt-3 w-full flex items-center gap-2 text-left text-[11px] font-semibold text-[#854d0e] bg-[#fef9c3] border border-[#fde047] rounded-lg px-3 py-2 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>
                {language === 'te'
                  ? 'మైక్ బ్లాక్ అయింది — సరిచేయడానికి నొక్కండి'
                  : 'Mic blocked — tap to check & allow'}
              </span>
            </button>
          )}

          {interimTranscript && (
            <p className="mt-3 text-xs text-[#14532d] bg-[#e7f6ea] rounded-lg px-3 py-2">
              “{interimTranscript}”
            </p>
          )}

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={isListening ? onStopListen : onStartListen}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold text-white cursor-pointer transition-colors ${
                isListening ? 'bg-[#15803d]' : 'bg-[#14532d] hover:bg-[#166534]'
              }`}
            >
              {isListening ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{isListening ? (language === 'te' ? 'ఆపు' : 'Stop Listening') : language === 'te' ? 'మాట్లాడండి' : 'Speak Command'}</span>
            </button>
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={voiceMuted ? 'Unmute voice replies' : 'Mute voice replies'}
                className={`p-2.5 rounded-xl border cursor-pointer ${
                  voiceMuted
                    ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]'
                    : 'border-[#d1edd6] text-[#113b22] hover:bg-[#f4faf5]'
                }`}
              >
                {voiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onRepeat}
              disabled={!canRepeat}
              aria-label="Repeat last response"
              className="p-2.5 rounded-xl border border-[#d1edd6] text-[#113b22] hover:bg-[#f4faf5] disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-[#e7f6ea]">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-medium text-[#4b6352]">
                {language === 'te' ? 'త్వరిత డెమో వాయిస్ ఆదేశాలు' : 'Demo voice presets'}
              </p>
              {onOpenMicCheck && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenMicCheck();
                  }}
                  className="text-[11px] font-semibold text-[#14532d] hover:underline cursor-pointer"
                >
                  {language === 'te' ? 'మైక్ చెక్' : 'Mic Check'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_COMMANDS.map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  onClick={() => {
                    onDemoCommand(item.cmd);
                    setOpen(false);
                  }}
                  className="text-left text-[11px] font-medium text-[#14532d] bg-[#f4faf5] hover:bg-[#e7f6ea] border border-[#dceee0] rounded-lg px-2.5 py-2 transition-colors truncate cursor-pointer"
                >
                  {language === 'te' ? item.labelTe : item.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Open voice command menu"
          className="px-3.5 py-2.5 rounded-full bg-white border border-[#cfe5d2] text-[#113b22] shadow-md text-xs font-semibold hover:bg-[#f4faf5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {language === 'te' ? 'ఆదేశాలు' : 'Commands'}
        </button>
        <button
          type="button"
          onClick={isListening ? onStopListen : isSpeaking ? onStopSpeaking : onStartListen}
          aria-label={isListening ? 'Stop listening' : 'Activate voice assistant'}
          className={`relative flex items-center justify-center w-14 h-14 rounded-full text-white shadow-lg transition-transform active:scale-95 cursor-pointer ${
            isListening
              ? 'bg-[#15803d] ring-4 ring-[#bbf7d0]'
              : isSpeaking
                ? 'bg-[#a16207] ring-4 ring-[#fef08a]'
                : micPermissionStatus === 'denied'
                  ? 'bg-[#991b1b] ring-4 ring-[#fecaca]'
                  : 'bg-[#14532d] hover:bg-[#166534]'
          }`}
        >
          {isListening && (
            <span className="absolute inset-0 rounded-full bg-[#16a34a]/35 voice-ring-animate pointer-events-none" />
          )}
          {isListening ? (
            <Square className="w-5 h-5 fill-current relative z-10" />
          ) : isSpeaking ? (
            <VolumeX className="w-5 h-5 relative z-10" />
          ) : (
            <Mic className="w-6 h-6 relative z-10" />
          )}
        </button>
      </div>
    </div>
  );
}
