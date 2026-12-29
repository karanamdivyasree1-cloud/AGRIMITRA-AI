import {
  ArrowRight,
  Bell,
  CloudSun,
  Droplets,
  Landmark,
  Mic,
  PhoneCall,
  ShieldAlert,
  ShoppingBasket,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import { APP_IMAGES } from '../data/assets';
import type { MicPermissionState } from '../hooks/useVoiceEngine';
import type {
  AgentLog,
  AppNotification,
  AppView,
  CropScanReport,
  Language,
  MarketListing,
  UserProfile,
  VoiceState,
  WaterReport,
  WeatherReport,
} from '../types';
import { ResilientImage } from './ResilientImage';
import { VoiceOrb } from './VoiceOrb';

interface FarmerDashboardProps {
  language: Language;
  userProfile: UserProfile;
  cropScans: CropScanReport[];
  listings: MarketListing[];
  waterReports: WaterReport[];
  latestWeather: WeatherReport | null;
  notifications: AppNotification[];
  recentAgents: AgentLog[];
  voiceState: VoiceState;
  isListening: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  interimTranscript: string;
  errorMessage: string | null;
  waveformLevels: number[];
  micPermissionStatus: MicPermissionState;
  isTestingMic: boolean;
  canRepeat: boolean;
  onStartListen: () => void;
  onStopListen: () => void;
  onPauseToggle: () => void;
  onStopSpeaking: () => void;
  onRepeat: () => void;
  onOpenMicCheck: () => void;
  onSpeak: (text: string, lang?: Language) => void;
  onNavigate: (view: AppView) => void;
  onDemoCommand: (command: string) => void;
}

const SUGGESTED_COMMANDS: Array<{ en: string; te: string; cmd: string }> = [
  { en: 'Show my crops', te: 'నా పంటలు చూపించు', cmd: 'Show my crops' },
  { en: 'Read my notifications', te: 'నా నోటిఫికేషన్లు చదువు', cmd: 'Read my notifications' },
  { en: "Check today's weather", te: 'ఈరోజు వాతావరణం', cmd: "Check today's weather in Vijayawada" },
  { en: 'Open my market listings', te: 'నా మార్కెట్ జాబితాలు', cmd: 'Open my market listings' },
  { en: 'Tell me my irrigation plan', te: 'నా నీటిపారుదల ప్లాన్', cmd: 'Tell me my irrigation plan' },
  { en: 'Show my last crop report', te: 'నా చివరి పంట నివేదిక', cmd: 'Show my last crop report' },
];

export function FarmerDashboard({
  language,
  userProfile,
  cropScans,
  listings,
  waterReports,
  latestWeather,
  notifications,
  recentAgents,
  voiceState,
  isListening,
  isSpeaking,
  isPaused,
  interimTranscript,
  errorMessage,
  waveformLevels,
  micPermissionStatus,
  isTestingMic,
  canRepeat,
  onStartListen,
  onStopListen,
  onPauseToggle,
  onStopSpeaking,
  onRepeat,
  onOpenMicCheck,
  onSpeak,
  onNavigate,
  onDemoCommand,
}: FarmerDashboardProps) {
  const te = language === 'te';
  const lastScan = cropScans[0];
  const lastWater = waterReports[0];
  const activeListings = listings.filter((l) => l.status !== 'closed');

  return (
    <div className="space-y-6">
      {/* Honest Microphone Permission Warning Banner */}
      {micPermissionStatus === 'denied' && (
        <div className="bg-[#fef9c3] border border-[#fde047] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#854d0e] shrink-0 mt-0.5" />
            <div className="text-xs text-[#713f12]">
              <p className="font-bold">
                {te ? 'మైక్రోఫోన్ అనుమతి బ్లాక్ చేయబడింది' : 'Microphone Permission Is Blocked'}
              </p>
              <p className="mt-0.5">
                {te
                  ? 'మాట్లాడి వాడటానికి బ్రౌజర్ సెట్టింగ్స్‌లో మైక్రోఫోన్‌ను అనుమతించండి లేదా డెమో వాయిస్ బటన్లను వాడండి.'
                  : 'Voice listening cannot start until microphone access is allowed in your browser settings.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenMicCheck}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#854d0e] text-white text-xs font-semibold hover:bg-[#713f12] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{te ? 'మైక్ సరిచేయి' : 'Check & Fix Mic'}</span>
          </button>
        </div>
      )}

      {/* Welcome Banner + Profile */}
      <div className="bg-white border border-[#dceee0] rounded-2xl p-6 flex flex-col lg:flex-row items-center justify-between gap-8">
        <div className="flex-1 space-y-3 text-center lg:text-left">
          <div className="flex flex-col lg:flex-row items-center gap-4">
            <div className="w-14 h-14 rounded-2xl overflow-hidden border border-[#cfe5d2] shrink-0">
              <ResilientImage
                src={APP_IMAGES.farmerPortrait}
                alt={userProfile.name}
                className="w-full h-full object-cover"
                fallbackTitle={userProfile.name}
              />
            </div>
            <div>
              <p className="text-xs font-medium text-[#166534]">
                {userProfile.isDemo ? 'DEMO DATA · ' : ''}
                {userProfile.location} · {userProfile.landholdingCategory}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0a2917]">
                {te ? `స్వాగతం, ${userProfile.name}` : `Welcome, ${userProfile.name}`}
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#3f5a49] max-w-xl">
            {te
              ? 'మీ పంటలు, వాతావరణం, మార్కెట్ మరియు ప్రభుత్వ పథకాలను కేవలం మాట్లాడి నియంత్రించండి.'
              : 'Control all six smart farming modules by voice — ask about crops, weather, market offers, schemes, or irrigation.'}
          </p>

          <div className="pt-2 flex flex-wrap justify-center lg:justify-start gap-2">
            {SUGGESTED_COMMANDS.map((c) => (
              <button
                key={c.cmd}
                type="button"
                onClick={() => onDemoCommand(c.cmd)}
                className="px-3 py-1.5 rounded-lg bg-[#f4faf5] hover:bg-[#e7f6ea] border border-[#dceee0] text-xs font-medium text-[#14532d] cursor-pointer whitespace-nowrap shrink-0"
              >
                “{te ? c.te : c.en}”
              </button>
            ))}
          </div>

          <div className="pt-1 flex flex-wrap justify-center lg:justify-start gap-3 text-xs">
            <button
              type="button"
              onClick={onOpenMicCheck}
              className="inline-flex items-center gap-1.5 font-semibold text-[#14532d] hover:underline cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{te ? 'మైక్ పరీక్ష & ఆదేశాల గైడ్' : 'Mic Check & Voice Guide'}</span>
            </button>
            <span className="text-[#a6c4ad]">·</span>
            <button
              type="button"
              onClick={() =>
                onSpeak(
                  te
                    ? 'కిసాన్ కాల్ సెంటర్ టోల్-ఫ్రీ నంబర్ 1800 180 1551. ఉదయం 6 గంటల నుండి రాత్రి 10 గంటల వరకు తెలుగులో సహాయం పొందవచ్చు.'
                    : 'The toll-free Kisan Call Centre helpline is 1800 180 1551, open from 6 AM to 10 PM daily in Telugu and English.',
                  language
                )
              }
              className="inline-flex items-center gap-1.5 font-semibold text-[#166534] hover:underline cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>{te ? 'కిసాన్ హెల్ప్‌లైన్: 1800-180-1551' : 'Hear Kisan Helpline (1800-180-1551)'}</span>
            </button>
          </div>
        </div>

        {/* Central Dashboard Voice Assistant */}
        <div className="shrink-0 lg:border-l lg:border-[#ebf4ec] lg:pl-8">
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
            compact
          />
        </div>
      </div>

      {/* Primary KPI / Summary Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('crop-doctor')}
          className="text-left bg-white border border-[#dceee0] hover:border-[#166534]/50 rounded-2xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#14532d]">
            <Stethoscope className="w-5 h-5" />
            <ArrowRight className="w-4 h-4 opacity-60" />
          </div>
          <p className="mt-3 text-xs font-medium text-[#4b6352]">{te ? 'అగ్రిడాక్టర్ AI' : 'Crop Doctor'}</p>
          <p className="mt-0.5 text-lg font-bold text-[#0a2917] tabular-nums">
            {cropScans.length} {te ? 'నివేదికలు' : 'Reports'}
          </p>
          <p className="mt-1 text-xs text-[#3f5a49] truncate">
            {lastScan ? `${lastScan.cropName}: ${lastScan.diagnosis.confidenceLevel}` : 'Upload first photo'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('weather')}
          className="text-left bg-white border border-[#dceee0] hover:border-[#166534]/50 rounded-2xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#14532d]">
            <CloudSun className="w-5 h-5" />
            <ArrowRight className="w-4 h-4 opacity-60" />
          </div>
          <p className="mt-3 text-xs font-medium text-[#4b6352]">{te ? 'వాతావరణం' : 'Weather Widget'}</p>
          <p className="mt-0.5 text-lg font-bold text-[#0a2917] tabular-nums">
            {latestWeather ? `${latestWeather.temperature}°C` : 'Check Live'}
          </p>
          <p className="mt-1 text-xs text-[#3f5a49] truncate">
            {latestWeather ? `${latestWeather.condition} · ${latestWeather.location}` : 'Open-Meteo live forecast'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('market')}
          className="text-left bg-white border border-[#dceee0] hover:border-[#166534]/50 rounded-2xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#14532d]">
            <ShoppingBasket className="w-5 h-5" />
            <ArrowRight className="w-4 h-4 opacity-60" />
          </div>
          <p className="mt-3 text-xs font-medium text-[#4b6352]">{te ? 'రైతు మార్కెట్' : 'Market Listings'}</p>
          <p className="mt-0.5 text-lg font-bold text-[#0a2917] tabular-nums">
            {activeListings.length} {te ? 'సక్రియ జాబితాలు' : 'Active'}
          </p>
          <p className="mt-1 text-xs text-[#3f5a49] truncate">
            {listings[0] ? `${listings[0].cropName} · ₹${listings[0].expectedPrice}/kg` : 'Post crop by voice'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('water')}
          className="text-left bg-white border border-[#dceee0] hover:border-[#166534]/50 rounded-2xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#14532d]">
            <Droplets className="w-5 h-5" />
            <ArrowRight className="w-4 h-4 opacity-60" />
          </div>
          <p className="mt-3 text-xs font-medium text-[#4b6352]">{te ? 'నీటి నిర్వహణ' : 'Water Management'}</p>
          <p className="mt-0.5 text-lg font-bold text-[#0a2917] tabular-nums">
            {waterReports.length} {te ? 'ప్లాన్‌లు' : 'Plans'}
          </p>
          <p className="mt-1 text-xs text-[#3f5a49] truncate">
            {lastWater ? `${lastWater.intake.cropName} · ${lastWater.intake.irrigationMethod}` : 'Plan irrigation'}
          </p>
        </button>
      </div>

      {/* Middle Row: My Crops + Notifications + Schemes */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#dceee0] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0a2917]">{te ? 'నా పంటలు' : 'My Crops'}</h2>
            <button
              type="button"
              onClick={() => onNavigate('schemes')}
              className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
            >
              {te ? 'పథకాలు →' : 'Schemes →'}
            </button>
          </div>
          <div className="divide-y divide-[#ebf4ec]">
            {(userProfile.primaryCrops.length ? userProfile.primaryCrops : ['Tomato', 'Paddy']).map((crop) => (
              <div key={crop} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#113b22]">{crop}</p>
                  <p className="text-xs text-[#4b6352]">{userProfile.village || 'Field plot'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('crop-doctor')}
                  className="text-xs font-semibold text-[#14532d] hover:underline cursor-pointer"
                >
                  {te ? 'తనిఖీ' : 'Inspect'}
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('schemes')}
            className="w-full py-2.5 px-3 rounded-xl bg-[#f4faf5] hover:bg-[#e7f6ea] border border-[#dceee0] text-xs font-semibold text-[#14532d] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Landmark className="w-4 h-4" />
            <span>{te ? 'ప్రభుత్వ పథకాలను చూడండి' : 'Explore Government Schemes'}</span>
          </button>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#dceee0] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0a2917] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#166534]" />
              <span>{te ? 'నోటిఫికేషన్లు' : 'Notifications'}</span>
            </h2>
            <button
              type="button"
              onClick={() =>
                onSpeak(
                  notifications
                    .slice(0, 3)
                    .map((n) => (te ? n.detailTe : n.detailEn))
                    .join('. '),
                  language
                )
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532d] hover:underline cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{te ? 'చదువు' : 'Read'}</span>
            </button>
          </div>
          <div className="divide-y divide-[#ebf4ec]">
            {notifications.slice(0, 4).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate(n.module)}
                className="w-full text-left py-2.5 hover:bg-[#f8faf8] rounded-lg px-1 cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#0a2917]">{te ? n.titleTe : n.titleEn}</p>
                <p className="text-[11px] text-[#4b6352] mt-0.5">{te ? n.detailTe : n.detailEn}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#dceee0] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0a2917]">
              {te ? 'ఇటీవలి AI కార్యకలాపాలు' : 'Recent AI Activity'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
            >
              {te ? 'అన్నీ →' : 'Monitor →'}
            </button>
          </div>
          <div className="divide-y divide-[#ebf4ec]">
            {recentAgents.slice(0, 5).map((a) => (
              <div key={a.taskId} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#113b22] truncate">{a.agentName}</p>
                  <p className="text-[11px] text-[#4b6352] truncate">{a.resultSummary}</p>
                </div>
                <span className="text-[11px] font-medium capitalize text-[#166534] shrink-0">
                  {a.status.replace('-', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
