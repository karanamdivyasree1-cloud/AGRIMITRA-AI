import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Mic,
  Volume2,
  VolumeX,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  X,
  PhoneCall,
} from 'lucide-react';
import type { MicPermissionState, MicTestResult, SpeechRateOption } from '../hooks/useVoiceEngine';
import type { Language } from '../types';

export interface VoiceDiagnosticsPanelProps {
  variant?: 'modal' | 'inline';
  language: Language;
  micPermissionStatus: MicPermissionState;
  micSupported: boolean;
  mediaDevicesSupported: boolean;
  speechSynthesisSupported: boolean;
  isSecureContext: boolean;
  availableTeluguVoice: boolean;
  isTestingMic: boolean;
  micTestLevel: number;
  micTestResult: MicTestResult;
  micTestMessage: string | null;
  speechRate: SpeechRateOption;
  voiceMuted: boolean;
  autoListenAfterReply: boolean;
  onRequestMicTest: (withSoundTest?: boolean) => void;
  onRefreshPermission: () => void;
  onTestSpeaker: () => void;
  onSpeechRateChange: (rate: SpeechRateOption) => void;
  onToggleMute: () => void;
  onToggleAutoListen: () => void;
  onRunCommand: (command: string) => void;
  onClose?: () => void;
}

const COMMAND_GROUPS: Array<{
  titleEn: string;
  titleTe: string;
  commands: Array<{ en: string; te: string; cmd: string }>;
}> = [
  {
    titleEn: 'Navigation & Modules',
    titleTe: 'మాడ్యూల్ నావిగేషన్',
    commands: [
      { en: 'Open crop doctor', te: 'క్రాప్ డాక్టర్ తెరువు', cmd: 'Open crop doctor' },
      { en: 'Show weather in Vijayawada', te: 'విజయవాడ వాతావరణం', cmd: 'Show weather in Vijayawada' },
      { en: 'Find government schemes', te: 'ప్రభుత్వ పథకాలు చూపించు', cmd: 'Find government schemes' },
      { en: 'Go to dashboard', te: 'డాష్‌బోర్డ్‌కి వెళ్లు', cmd: 'Go to dashboard' },
    ],
  },
  {
    titleEn: 'Farming & Market',
    titleTe: 'వ్యవసాయం & మార్కెట్',
    commands: [
      { en: 'Help me sell tomatoes', te: 'టమాటాలు అమ్మాలి', cmd: 'Help me sell tomatoes' },
      { en: 'Plan irrigation', te: 'నీటిపారుదల ప్లాన్', cmd: 'Plan drip irrigation for tomatoes' },
      { en: 'Read my notifications', te: 'నోటిఫికేషన్లు చదువు', cmd: 'Read my notifications' },
      { en: 'Show my last crop report', te: 'చివరి పంట నివేదిక', cmd: 'Show my last crop report' },
    ],
  },
  {
    titleEn: 'Voice Controls',
    titleTe: 'వాయిస్ నియంత్రణలు',
    commands: [
      { en: 'Change language to Telugu', te: 'తెలుగులోకి మార్చు', cmd: 'Change language to Telugu' },
      { en: 'Change language to English', te: 'ఇంగ్లీష్‌లోకి మార్చు', cmd: 'Change language to English' },
      { en: 'Repeat response', te: 'మళ్లీ చెప్పు', cmd: 'Repeat response' },
      { en: 'Clear conversation', te: 'సంభాషణ క్లియర్ చేయి', cmd: 'Clear conversation' },
    ],
  },
];

function StatusIcon({ ok, warn }: { ok: boolean; warn?: boolean }) {
  if (ok) return <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0" />;
  if (warn) return <AlertTriangle className="w-4 h-4 text-[#a16207] shrink-0" />;
  return <XCircle className="w-4 h-4 text-[#991b1b] shrink-0" />;
}

export function VoiceDiagnosticsPanel({
  variant = 'inline',
  language,
  micPermissionStatus,
  micSupported,
  mediaDevicesSupported,
  speechSynthesisSupported,
  isSecureContext,
  availableTeluguVoice,
  isTestingMic,
  micTestLevel,
  micTestResult,
  micTestMessage,
  speechRate,
  voiceMuted,
  autoListenAfterReply,
  onRequestMicTest,
  onRefreshPermission,
  onTestSpeaker,
  onSpeechRateChange,
  onToggleMute,
  onToggleAutoListen,
  onRunCommand,
  onClose,
}: VoiceDiagnosticsPanelProps) {
  const te = language === 'te';

  const permLabel =
    micPermissionStatus === 'granted'
      ? te ? 'అనుమతించబడింది' : 'Granted'
      : micPermissionStatus === 'prompt'
        ? te ? 'అనుమతి అవసరం' : 'Needs Permission'
        : micPermissionStatus === 'denied'
          ? te ? 'బ్లాక్ చేయబడింది' : 'Blocked'
          : micPermissionStatus === 'unsupported'
            ? te ? 'అందుబాటులో లేదు' : 'Unsupported'
            : te ? 'తనిఖీ చేయండి' : 'Not Checked Yet';

  const body = (
    <div className="space-y-5">
      {/* Header for inline vs modal */}
      {variant === 'modal' && (
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#e7f6ea]">
          <div>
            <p className="text-xs font-medium text-[#166534]">
              {te ? 'మైక్రోఫోన్ & వాయిస్ సెట్టింగ్స్' : 'Voice System Diagnostics'}
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-[#0a2917]">
              {te ? 'మైక్రోఫోన్ తనిఖీ & ఆదేశాల గైడ్' : 'Microphone Check & Voice Controls'}
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close voice diagnostics"
              className="p-2 rounded-lg text-[#365140] hover:bg-[#f4faf5] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      )}

      {/* Honest Permission & Hardware Check List */}
      <div className="bg-[#f4faf5] border border-[#dceee0] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#113b22] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#14532d]" />
            <span>{te ? 'బ్రౌజర్ అనుమతులు & సామర్థ్యాలు' : 'Permissions & Browser Checks'}</span>
          </p>
          <button
            type="button"
            onClick={onRefreshPermission}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#14532d] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>{te ? 'మళ్లీ చూడు' : 'Refresh'}</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white border border-[#dceee0] rounded-lg px-3 py-2.5">
            <span className="text-[#365140]">{te ? 'మైక్రోఫోన్ అనుమతి' : 'Microphone Permission'}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#113b22]">
              <StatusIcon
                ok={micPermissionStatus === 'granted'}
                warn={micPermissionStatus === 'prompt' || micPermissionStatus === 'unknown'}
              />
              <span>{permLabel}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white border border-[#dceee0] rounded-lg px-3 py-2.5">
            <span className="text-[#365140]">{te ? 'వాయిస్ రికగ్నిషన్' : 'Speech Recognition'}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#113b22]">
              <StatusIcon ok={micSupported} />
              <span>{micSupported ? (te ? 'సిద్ధం' : 'Supported') : (te ? 'లేదు' : 'Unavailable')}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white border border-[#dceee0] rounded-lg px-3 py-2.5">
            <span className="text-[#365140]">{te ? 'మాట్లాడే ఆడియో (TTS)' : 'Spoken Audio Output'}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#113b22]">
              <StatusIcon ok={speechSynthesisSupported} />
              <span>{speechSynthesisSupported ? (te ? 'సిద్ధం' : 'Supported') : (te ? 'లేదు' : 'Unavailable')}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white border border-[#dceee0] rounded-lg px-3 py-2.5">
            <span className="text-[#365140]">{te ? 'తెలుగు వాయిస్ ప్యాక్' : 'Telugu Voice Pack'}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#113b22]">
              <StatusIcon ok={availableTeluguVoice} warn={!availableTeluguVoice} />
              <span>
                {availableTeluguVoice
                  ? te ? 'లభ్యం' : 'Available'
                  : te ? 'ఫాల్‌బ్యాక్ వాయిస్' : 'Fallback'}
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white border border-[#dceee0] rounded-lg px-3 py-2.5 sm:col-span-2">
            <span className="text-[#365140]">{te ? 'సురక్షిత కనెక్షన్ (HTTPS) · మీడియా API' : 'Secure Context (HTTPS) · Media API'}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#113b22]">
              <StatusIcon ok={isSecureContext && mediaDevicesSupported} />
              <span>
                {isSecureContext ? 'HTTPS OK' : 'No HTTPS'} · {mediaDevicesSupported ? 'Mic API OK' : 'No API'}
              </span>
            </span>
          </div>
        </div>

        {/* Live Sound Check Meter */}
        <div className="pt-2 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRequestMicTest(true)}
              disabled={isTestingMic}
              className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#14532d] hover:bg-[#166534] text-white disabled:opacity-60 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>
                {isTestingMic
                  ? te ? '2.5 సెకన్లు మాట్లాడండి...' : 'Listening for mic test...'
                  : micPermissionStatus === 'granted'
                    ? te ? 'మైక్రోఫోన్ శబ్దం పరీక్షించు' : 'Test Microphone Level'
                    : te ? 'మైక్రోఫోన్ అనుమతి ఇచ్చి పరీక్షించు' : 'Allow & Test Microphone'}
              </span>
            </button>

            <button
              type="button"
              onClick={onTestSpeaker}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white border border-[#cfe5d2] text-[#113b22] hover:bg-[#e7f6ea] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>{te ? 'స్పీకర్ పరీక్ష' : 'Test Speaker'}</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#4b6352]">
              <span>{te ? 'మైక్రోఫోన్ ఇన్‌పుట్ స్థాయి' : 'Live Mic Input Level'}</span>
              <span className="tabular-nums font-semibold">{micTestLevel}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#dceee0] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  micTestResult === 'ok'
                    ? 'bg-[#15803d]'
                    : micTestResult === 'error'
                      ? 'bg-[#991b1b]'
                      : isTestingMic
                        ? 'bg-[#16a34a]'
                        : 'bg-[#ca8a04]'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, micTestLevel))}%` }}
              />
            </div>
          </div>

          {micTestMessage && (
            <p
              className={`text-xs rounded-lg px-3 py-2 border ${
                micTestResult === 'ok'
                  ? 'bg-[#e7f6ea] border-[#bbf7d0] text-[#14532d]'
                  : micTestResult === 'error'
                    ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                    : 'bg-[#fef9c3] border-[#fde047] text-[#854d0e]'
              }`}
            >
              {micTestMessage}
            </p>
          )}
        </div>

        {/* Unblock Steps when Denied */}
        {micPermissionStatus === 'denied' && (
          <div className="rounded-xl bg-[#fef9c3]/70 border border-[#fde047] p-3.5 text-xs text-[#713f12] space-y-1.5">
            <p className="font-bold">
              {te ? 'బ్లాక్ చేసిన మైక్రోఫోన్‌ను ఎలా అనుమతించాలి:' : 'How to unblock microphone in your browser:'}
            </p>
            <ol className="list-decimal list-inside space-y-1">
              <li>
                {te
                  ? 'బ్రౌజర్ చిరునామా బార్ ఎడమవైపు ఉన్న లాక్ / సెట్టింగ్స్ చిహ్నాన్ని క్లిక్ చేయండి.'
                  : 'Click the lock or site-settings icon on the left of your browser address bar.'}
              </li>
              <li>
                {te
                  ? 'Microphone ఎంపికను "Allow" కు మార్చండి.'
                  : 'Find Microphone and change it from Block to Allow.'}
              </li>
              <li>
                {te
                  ? 'పేజీని రీలోడ్ చేసి "మైక్రోఫోన్ శబ్దం పరీక్షించు" బటన్ నొక్కండి.'
                  : 'Reload the page and tap "Test Microphone Level" above.'}
              </li>
            </ol>
          </div>
        )}
      </div>

      {/* Accessibility Voice Preferences */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="bg-white border border-[#dceee0] rounded-xl p-3.5 space-y-2">
          <p className="text-[11px] font-semibold text-[#4b6352]">
            {te ? 'మాట్లాడే వేగం' : 'Speech Speed'}
          </p>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#f4faf5] rounded-lg border border-[#dceee0]">
            {([0.8, 1.0, 1.2] as SpeechRateOption[]).map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onSpeechRateChange(rate)}
                className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer tabular-nums ${
                  speechRate === rate ? 'bg-white text-[#14532d] shadow-sm' : 'text-[#4b6352]'
                }`}
              >
                {rate}×
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className={`text-left border rounded-xl p-3.5 transition-colors cursor-pointer ${
            voiceMuted
              ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
              : 'bg-white border-[#dceee0] text-[#113b22] hover:bg-[#f4faf5]'
          }`}
        >
          <p className="text-[11px] font-semibold opacity-75">
            {te ? 'స్పీకర్ అవుట్‌పుట్' : 'Voice Reply Audio'}
          </p>
          <div className="mt-2 flex items-center gap-2 text-xs font-bold">
            {voiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#15803d]" />}
            <span>
              {voiceMuted
                ? te ? 'మ్యూట్‌లో ఉంది' : 'Muted'
                : te ? 'ధ్వని ఆన్‌లో ఉంది' : 'Sound On'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onToggleAutoListen}
          className={`text-left border rounded-xl p-3.5 transition-colors cursor-pointer ${
            autoListenAfterReply
              ? 'bg-[#e7f6ea] border-[#86efac] text-[#14532d]'
              : 'bg-white border-[#dceee0] text-[#113b22] hover:bg-[#f4faf5]'
          }`}
        >
          <p className="text-[11px] font-semibold opacity-75">
            {te ? 'హ్యాండ్స్-ఫ్రీ మోడ్' : 'Hands-Free Flow'}
          </p>
          <div className="mt-2 flex items-center gap-2 text-xs font-bold">
            <Sparkles className="w-4 h-4 text-[#a16207]" />
            <span>
              {autoListenAfterReply
                ? te ? 'ఆటో-లిజన్ ఆన్' : 'Auto-Listen On'
                : te ? 'ఆటో-లిజన్ ఆఫ్' : 'Auto-Listen Off'}
            </span>
          </div>
        </button>
      </div>

      {/* Bilingual Voice Command Cheat Sheet */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-[#113b22]">
          {te ? 'మీరు మాట్లాడగల ముఖ్యమైన వాయిస్ ఆదేశాలు (ఒక్క ట్యాప్‌లో పరీక్షించండి)' : 'Voice Command Guide (tap any command to run)'}
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          {COMMAND_GROUPS.map((group) => (
            <div key={group.titleEn} className="bg-white border border-[#dceee0] rounded-xl p-3 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#166534]">
                {te ? group.titleTe : group.titleEn}
              </p>
              {group.commands.map((c) => (
                <button
                  key={c.cmd}
                  type="button"
                  onClick={() => {
                    onRunCommand(c.cmd);
                    onClose?.();
                  }}
                  className="w-full text-left text-[11px] font-medium text-[#113b22] bg-[#f4faf5] hover:bg-[#e7f6ea] border border-[#ebf4ec] rounded-lg px-2.5 py-2 transition-colors cursor-pointer"
                >
                  “{te ? c.te : c.en}”
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Kisan Call Centre Spoken Helpline */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#e7f6ea] border border-[#cfe5d2] rounded-xl p-3.5">
        <div className="flex items-center gap-2.5">
          <PhoneCall className="w-4 h-4 text-[#14532d] shrink-0" />
          <div className="text-xs">
            <p className="font-bold text-[#113b22]">
              {te ? 'కిసాన్ కాల్ సెంటర్ (టోల్-ఫ్రీ)' : 'Kisan Call Centre (Toll-Free)'}
            </p>
            <p className="text-[#365140]">
              1800-180-1551 · {te ? 'ఉదయం 6:00 – రాత్రి 10:00' : '6:00 AM – 10:00 PM IST'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onRunCommand('Read Kisan helpline number');
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#cfe5d2] text-xs font-semibold text-[#14532d] hover:bg-[#f4faf5] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>{te ? 'వినిపించు' : 'Read Aloud'}</span>
        </button>
      </div>
    </div>
  );

  if (variant === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/45 backdrop-blur-xs" onClick={onClose} />
        <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white border border-[#cfe5d2] rounded-2xl shadow-2xl p-5 sm:p-6">
          {body}
        </div>
      </div>
    );
  }

  return body;
}
