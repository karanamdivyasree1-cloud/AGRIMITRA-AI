import {
  ArrowRight,
  Download,
  Languages,
  Mic,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import type { MicPermissionState, MicTestResult, SpeechRateOption } from '../../hooks/useVoiceEngine';
import type { AgentLog, AppView, Language, VoiceMessage, VoiceState } from '../../types';
import { VoiceDiagnosticsPanel } from '../VoiceDiagnosticsPanel';
import { VoiceOrb } from '../VoiceOrb';

interface MultiVoiceModuleProps {
  language: Language;
  messages: VoiceMessage[];
  recentAgents: AgentLog[];
  voiceState: VoiceState;
  isListening: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  interimTranscript: string;
  errorMessage: string | null;
  waveformLevels: number[];
  canRepeat: boolean;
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
  onOpenMicCheck: () => void;
  onStartListen: () => void;
  onStopListen: () => void;
  onPauseToggle: () => void;
  onStopSpeaking: () => void;
  onRepeat: () => void;
  onSpeakText: (text: string, lang: Language) => void;
  onClearConversation: () => void;
  onLanguageChange: (lang: Language) => void;
  onProcessTranscript: (transcript: string) => void;
  onNavigate: (view: AppView) => void;
}

const DEMO_UTTERANCES: Array<{ label: string; utterance: string; note: string }> = [
  {
    label: 'Telugu crop problem',
    utterance: 'Naaku tomato pantalo samasya undi.',
    note: 'Translates to English & offers AgriDoctor AI',
  },
  {
    label: 'Sell tomatoes',
    utterance: 'Help me sell five hundred kilograms of tomatoes.',
    note: 'Routes to Rythu Market AI',
  },
  {
    label: 'Vijayawada weather',
    utterance: "What's the weather in Vijayawada tomorrow?",
    note: 'Routes to Weather Intelligence',
  },
  {
    label: 'Govt schemes',
    utterance: 'Find government schemes for a rice farmer in Andhra Pradesh.',
    note: 'Routes to Rythu Mitra AI',
  },
  {
    label: 'Irrigation plan',
    utterance: 'Plan drip irrigation for flowering tomatoes.',
    note: 'Routes to Water Management AI',
  },
  {
    label: 'Switch to Telugu',
    utterance: 'Change language to Telugu.',
    note: 'Switches spoken & UI language',
  },
];

export function MultiVoiceModule({
  language,
  messages,
  recentAgents,
  voiceState,
  isListening,
  isSpeaking,
  isPaused,
  interimTranscript,
  errorMessage,
  waveformLevels,
  canRepeat,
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
  onOpenMicCheck,
  onStartListen,
  onStopListen,
  onPauseToggle,
  onStopSpeaking,
  onRepeat,
  onSpeakText,
  onClearConversation,
  onLanguageChange,
  onProcessTranscript,
  onNavigate,
}: MultiVoiceModuleProps) {
  const te = language === 'te';
  const [rightTab, setRightTab] = useState<'transcript' | 'diagnostics'>('transcript');

  const handleDownloadTranscript = () => {
    if (messages.length === 0) return;
    const lines = [
      'AgriMitra AI — Read-Only Voice Conversation Summary',
      `Exported: ${new Date().toLocaleString()}`,
      '--------------------------------------------------',
      '',
      ...messages.flatMap((m) => {
        const who = m.role === 'farmer' ? 'Farmer (spoken)' : 'AgriMitra AI';
        const row = [`[${new Date(m.timestamp).toLocaleTimeString()}] ${who} (${m.language.toUpperCase()}): ${m.originalText}`];
        if (m.translatedText && m.translatedText !== m.originalText) {
          row.push(`  Translation (${m.translatedLanguage?.toUpperCase() || ''}): ${m.translatedText}`);
        }
        return [...row, ''];
      }),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agrimitra-voice-summary-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReadSummary = () => {
    const recent = messages.slice(-4);
    if (recent.length === 0) return;
    const summary = recent
      .map((m) => `${m.role === 'farmer' ? (te ? 'మీరు చెప్పారు: ' : 'You said: ') : te ? 'అగ్రిమిత్ర సమాధానం: ' : 'AgriMitra replied: '}${m.originalText}`)
      .join('. ');
    onSpeakText(summary, language);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#166534]">
            {te ? 'మాడ్యూల్ 01 · వాయిస్ సహాయకుడు' : 'Module 01 · Voice-Only Workspace'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a2917]">
            {te ? 'మల్టీ వాయిస్ AI సహాయకుడు' : 'Multi Voice AI Assistant'}
          </h1>
          <p className="mt-1 text-sm text-[#3f5a49]">
            {te
              ? 'తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి. టైపింగ్ లేకుండానే అనువాదం, మార్గదర్శకం మరియు మాడ్యూల్ నావిగేషన్.'
              : 'Speak freely in Telugu or English for translation, intent understanding, and guided navigation across all modules.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 bg-[#e7f6ea] rounded-lg border border-[#d1edd6]">
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                language === 'en' ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#365140]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('te')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                language === 'te' ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#365140]'
              }`}
            >
              తెలుగు
            </button>
          </div>
          <button
            type="button"
            onClick={onClearConversation}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#d1edd6] text-[#3f5a49] hover:bg-[#fef2f2] hover:text-[#991b1b] disabled:opacity-40 cursor-pointer min-h-[38px]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{te ? 'క్లియర్' : 'Clear'}</span>
          </button>
        </div>
      </div>

      {/* Quick Voice Preferences Strip */}
      <div className="bg-white border border-[#dceee0] rounded-2xl p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRightTab(rightTab === 'diagnostics' ? 'transcript' : 'diagnostics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              micPermissionStatus === 'denied'
                ? 'bg-[#fef9c3] border-[#fde047] text-[#854d0e]'
                : rightTab === 'diagnostics'
                  ? 'bg-[#14532d] border-[#14532d] text-white'
                  : 'bg-[#f4faf5] border-[#dceee0] text-[#14532d] hover:bg-[#e7f6ea]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>
              {micPermissionStatus === 'denied'
                ? te ? 'మైక్ బ్లాక్ అయింది' : 'Fix Mic Permission'
                : te ? 'మైక్ పరీక్ష & గైడ్' : 'Mic Check & Guide'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              voiceMuted
                ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                : 'bg-white border-[#dceee0] text-[#113b22] hover:bg-[#f4faf5]'
            }`}
          >
            {voiceMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#15803d]" />}
            <span>{voiceMuted ? (te ? 'మ్యూట్' : 'Muted') : te ? 'ధ్వని ఆన్' : 'Voice On'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoListen}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              autoListenAfterReply
                ? 'bg-[#e7f6ea] border-[#86efac] text-[#14532d]'
                : 'bg-white border-[#dceee0] text-[#365140] hover:bg-[#f4faf5]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#a16207]" />
            <span>{autoListenAfterReply ? (te ? 'ఆటో-లిజన్ ఆన్' : 'Auto-Listen On') : te ? 'ఆటో-లిజన్ ఆఫ్' : 'Auto-Listen Off'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#4b6352] font-medium">{te ? 'వేగం' : 'Speed'}</span>
          <div className="inline-flex items-center p-0.5 bg-[#f4faf5] rounded-lg border border-[#dceee0]">
            {([0.8, 1.0, 1.2] as SpeechRateOption[]).map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onSpeechRateChange(rate)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer tabular-nums ${
                  speechRate === rate ? 'bg-white text-[#14532d] shadow-sm' : 'text-[#4b6352]'
                }`}
              >
                {rate}×
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Central Orb + Transcript Feed / Diagnostics */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#dceee0] rounded-2xl p-6 sm:p-8 flex flex-col items-center">
          <VoiceOrb
            voiceState={voiceState}
            isListening={isListening}
            isSpeaking={isSpeaking}
            isPaused={isPaused}
            language={language}
            waveformLevels={waveformLevels}
            interimTranscript={interimTranscript}
            errorMessage={errorMessage}
            micPermissionStatus={micPermissionStatus}
            isTestingMic={isTestingMic}
            onStartListen={onStartListen}
            onStopListen={onStopListen}
            onPauseToggle={onPauseToggle}
            onStopSpeaking={onStopSpeaking}
            onRepeat={onRepeat}
            onOpenMicCheck={onOpenMicCheck}
            canRepeat={canRepeat}
          />

          <div className="w-full mt-8 pt-6 border-t border-[#ebf4ec]">
            <p className="text-xs font-semibold text-[#113b22] mb-2.5">
              {te
                ? 'డెమో వాయిస్ ఆదేశాలు (మైక్ లేకుండా పరీక్షించడానికి)'
                : 'Demo voice utterances (tap to speak without mic)'}
            </p>
            <div className="space-y-2">
              {DEMO_UTTERANCES.map((item) => (
                <button
                  key={item.utterance}
                  type="button"
                  onClick={() => onProcessTranscript(item.utterance)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#f4faf5] hover:bg-[#e7f6ea] border border-[#dceee0] transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#14532d]">“{item.utterance}”</p>
                  <p className="text-[11px] text-[#4b6352] mt-0.5">
                    {item.label} · {item.note}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Panel: Read-only Transcript History OR Mic Check & Guide */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#dceee0] rounded-2xl p-6 min-h-[340px] flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#ebf4ec]">
              <div className="inline-flex items-center p-1 bg-[#f4faf5] rounded-lg border border-[#dceee0]">
                <button
                  type="button"
                  onClick={() => setRightTab('transcript')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    rightTab === 'transcript' ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#4b6352]'
                  }`}
                >
                  {te ? `సంభాషణ (${messages.length})` : `Transcript (${messages.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('diagnostics')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    rightTab === 'diagnostics' ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#4b6352]'
                  }`}
                >
                  {te ? 'మైక్ చెక్ & గైడ్' : 'Mic Check & Guide'}
                </button>
              </div>

              {rightTab === 'transcript' && messages.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReadSummary}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f4faf5] hover:bg-[#e7f6ea] border border-[#dceee0] text-[11px] font-semibold text-[#14532d] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{te ? 'సారాంశం విను' : 'Read Summary'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTranscript}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#f4faf5] border border-[#dceee0] text-[11px] font-semibold text-[#365140] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{te ? 'సేవ్ (.txt)' : 'Export .txt'}</span>
                  </button>
                </div>
              )}
            </div>

            {rightTab === 'diagnostics' ? (
              <div className="mt-4">
                <VoiceDiagnosticsPanel
                  variant="inline"
                  language={language}
                  micPermissionStatus={micPermissionStatus}
                  micSupported={micSupported}
                  mediaDevicesSupported={mediaDevicesSupported}
                  speechSynthesisSupported={speechSynthesisSupported}
                  isSecureContext={isSecureContext}
                  availableTeluguVoice={availableTeluguVoice}
                  isTestingMic={isTestingMic}
                  micTestLevel={micTestLevel}
                  micTestResult={micTestResult}
                  micTestMessage={micTestMessage}
                  speechRate={speechRate}
                  voiceMuted={voiceMuted}
                  autoListenAfterReply={autoListenAfterReply}
                  onRequestMicTest={onRequestMicTest}
                  onRefreshPermission={onRefreshPermission}
                  onTestSpeaker={onTestSpeaker}
                  onSpeechRateChange={onSpeechRateChange}
                  onToggleMute={onToggleMute}
                  onToggleAutoListen={onToggleAutoListen}
                  onRunCommand={(cmd) => {
                    setRightTab('transcript');
                    onProcessTranscript(cmd);
                  }}
                />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4">
                <Languages className="w-9 h-9 text-[#166534]/50 mb-3" />
                <p className="text-sm font-semibold text-[#113b22]">
                  {te ? 'ఇంకా సంభాషణ ప్రారంభం కాలేదు' : 'No voice conversation yet'}
                </p>
                <p className="mt-1 text-xs text-[#4b6352] max-w-sm">
                  {te
                    ? 'ఎడమవైపు ఉన్న మైక్రోఫోన్ నొక్కి తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి — టైపింగ్ బాక్స్ లేదు.'
                    : 'Tap the central microphone and speak in Telugu or English, or select one of the demo voice utterances to see the multi-agent orchestrator respond.'}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4 max-h-[460px] overflow-y-auto pr-1">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-4 border ${
                      msg.role === 'farmer'
                        ? 'bg-[#f4faf5] border-[#dceee0]'
                        : 'bg-white border-[#c8e0cb]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#4b6352] mb-1.5">
                      <span className="font-semibold text-[#14532d]">
                        {msg.role === 'farmer'
                          ? te ? 'రైతు చెప్పారు' : 'Farmer (spoken)'
                          : 'AgriMitra AI'}
                        {' · '}
                        {msg.language === 'te' ? 'Telugu' : 'English'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSpeakText(msg.originalText, msg.language)}
                          className="inline-flex items-center gap-1 text-[#14532d] hover:underline cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{te ? 'వినండి' : 'Play'}</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-medium text-[#0a2917] leading-relaxed">{msg.originalText}</p>

                    {msg.translatedText && msg.translatedText !== msg.originalText && (
                      <p className="mt-2 pt-2 border-t border-[#e7f6ea] text-xs text-[#365140]">
                        <span className="font-semibold">
                          {msg.translatedLanguage === 'te' ? 'తెలుగు అనువాదం: ' : 'English translation: '}
                        </span>
                        {msg.translatedText}
                      </p>
                    )}

                    {msg.followUpQuestion && msg.role === 'assistant' && (
                      <p className="mt-2 text-xs font-medium text-[#a16207]">
                        {te ? 'తదుపరి ప్రశ్న: ' : 'Follow-up: '}
                        {msg.followUpQuestion}
                      </p>
                    )}

                    {msg.targetModule && msg.targetModule !== 'voice' && msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => onNavigate(msg.targetModule!)}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532d] hover:underline cursor-pointer"
                      >
                        <span>
                          {te ? `${msg.targetModule} తెరువు` : `Open ${msg.targetModule.replace('-', ' ')}`}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Multi-Agent Execution Activity */}
          <div className="bg-white border border-[#dceee0] rounded-2xl p-6">
            <h3 className="text-sm font-bold text-[#0a2917]">
              {te ? 'ఇటీవలి AI ఏజెంట్ల పనితీరు' : 'Recent Orchestrator Agent Trace'}
            </h3>
            <div className="mt-3 divide-y divide-[#ebf4ec]">
              {recentAgents.slice(0, 6).map((agent) => (
                <div key={agent.taskId} className="py-2.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#113b22]">{agent.agentName}</p>
                    <p className="text-xs text-[#4b6352] truncate">{agent.resultSummary}</p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold capitalize whitespace-nowrap shrink-0 ${
                      agent.status === 'completed'
                        ? 'text-[#15803d]'
                        : agent.status === 'failed'
                          ? 'text-[#991b1b]'
                          : agent.status === 'needs-verification'
                            ? 'text-[#a16207]'
                            : 'text-[#4b6352]'
                    }`}
                  >
                    {agent.status.replace('-', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
