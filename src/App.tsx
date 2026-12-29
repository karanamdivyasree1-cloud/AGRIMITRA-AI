import {
  CloudSun,
  Droplets,
  Home,
  Landmark,
  LayoutDashboard,
  Menu,
  Mic,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Stethoscope,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { AdminConsole } from './components/AdminConsole';
import { FarmerDashboard } from './components/FarmerDashboard';
import { FloatingVoiceDock } from './components/FloatingVoiceDock';
import { LandingPage } from './components/LandingPage';
import { AgriDoctorModule } from './components/modules/AgriDoctorModule';
import { MultiVoiceModule } from './components/modules/MultiVoiceModule';
import { RythuMarketModule } from './components/modules/RythuMarketModule';
import { RythuMitraModule } from './components/modules/RythuMitraModule';
import { WaterManagementModule } from './components/modules/WaterManagementModule';
import { WeatherModule } from './components/modules/WeatherModule';
import { VoiceDiagnosticsPanel } from './components/VoiceDiagnosticsPanel';
import { useAgriStore } from './hooks/useAgriStore';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import type { AppView, OrchestratorResponse, UserRole } from './types';

const NAV_ITEMS: Array<{ id: AppView; labelEn: string; labelTe: string; icon: typeof Mic }> = [
  { id: 'dashboard', labelEn: 'Dashboard', labelTe: 'డాష్‌బోర్డ్', icon: LayoutDashboard },
  { id: 'voice', labelEn: 'Multi Voice AI', labelTe: 'వాయిస్ సహాయకుడు', icon: Mic },
  { id: 'crop-doctor', labelEn: 'AgriDoctor AI', labelTe: 'అగ్రిడాక్టర్ AI', icon: Stethoscope },
  { id: 'market', labelEn: 'Rythu Market AI', labelTe: 'రైతు మార్కెట్', icon: ShoppingBasket },
  { id: 'schemes', labelEn: 'Rythu Mitra AI', labelTe: 'రైతు మిత్ర', icon: Landmark },
  { id: 'weather', labelEn: 'Weather Intel', labelTe: 'వాతావరణం', icon: CloudSun },
  { id: 'water', labelEn: 'Water Mgmt AI', labelTe: 'నీటి నిర్వహణ', icon: Droplets },
  { id: 'admin', labelEn: 'Admin Monitor', labelTe: 'అడ్మిన్ పర్యవేక్షణ', icon: ShieldCheck },
];

export default function App() {
  const store = useAgriStore();
  const voice = useVoiceEngine(store.language);
  const [view, setView] = useState<AppView>('landing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [micCheckOpen, setMicCheckOpen] = useState(false);
  const transcriptHandlerRef = useRef<((transcript: string) => void) | null>(null);

  const te = store.language === 'te';

  const handleTestSpeaker = useCallback(() => {
    voice.speak(
      store.language === 'te'
        ? 'నమస్కారం! అగ్రిమిత్ర AI స్పీకర్ స్పష్టంగా పనిచేస్తోంది.'
        : 'Hello! AgriMitra AI speaker audio is working clearly.',
      store.language
    );
  }, [store.language, voice]);

  const handleGlobalTranscript = useCallback(
    async (transcript: string) => {
      const cleaned = transcript.trim();
      if (!cleaned) return;

      // Instant local spoken helpline shortcut (no latency or typing)
      if (/kisan\s*helpline|helpline\s*number/i.test(cleaned)) {
        const msg =
          store.language === 'te'
            ? 'కిసాన్ కాల్ సెంటర్ టోల్-ఫ్రీ నంబర్ 1800 180 1551. ప్రతిరోజు ఉదయం 6 గంటల నుండి రాత్రి 10 గంటల వరకు తెలుగులో సహాయం పొందవచ్చు.'
            : 'The toll-free Kisan Call Centre helpline is 1800 180 1551, available daily from 6:00 AM to 10:00 PM IST.';
        store.addMessage({
          id: `m-h-${Date.now()}`,
          role: 'assistant',
          language: store.language,
          originalText: msg,
          timestamp: new Date().toISOString(),
        });
        voice.speak(msg, store.language);
        return;
      }

      // Record farmer's spoken turn immediately
      store.addMessage({
        id: `m-f-${Date.now()}`,
        role: 'farmer',
        language: store.language,
        originalText: cleaned,
        timestamp: new Date().toISOString(),
      });

      voice.setVoiceState('processing');
      try {
        const res = await fetch('/api/orchestrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: cleaned,
            language: store.language,
            currentView: view,
            contextSummary: store.messages
              .slice(-4)
              .map((m) => `${m.role}: ${m.originalText}`)
              .join('\n'),
            userProfile: store.userProfile,
          }),
        });

        const data = (await res.json()) as OrchestratorResponse & { error?: string };
        if (data.agentsExecuted) {
          store.appendAgentLogs(data.agentsExecuted);
        }

        if (!res.ok) {
          throw new Error(data.error || 'Voice orchestrator could not process your request.');
        }

        // Apply language switch if requested
        const nextLang = data.switchLanguage || store.language;
        if (data.switchLanguage) {
          store.setLanguage(data.switchLanguage);
        }

        // Handle built-in voice actions
        if (data.commandAction === 'stop-speaking') {
          voice.stopSpeaking();
          return;
        }
        if (data.commandAction === 'repeat-response') {
          voice.repeatLast();
          return;
        }
        if (data.commandAction === 'clear-conversation') {
          store.clearMessages();
          voice.speak(nextLang === 'te' ? 'సంభాషణ చరిత్ర క్లియర్ చేయబడింది.' : 'Conversation history cleared.', nextLang);
          return;
        }
        if (data.commandAction === 'read-notifications') {
          const noteSpeech = store.notifications
            .slice(0, 3)
            .map((n) => (nextLang === 'te' ? n.detailTe : n.detailEn))
            .join('. ');
          voice.speak(noteSpeech, nextLang);
        }

        // Record assistant reply
        store.addMessage({
          id: `m-a-${Date.now()}`,
          role: 'assistant',
          language: nextLang,
          originalText: nextLang === 'te' ? data.replyTe : data.replyEn,
          translatedText: nextLang === 'te' ? data.replyEn : data.replyTe,
          translatedLanguage: nextLang === 'te' ? 'en' : 'te',
          intent: data.intent,
          targetModule: data.targetModule,
          followUpQuestion: data.followUpQuestion,
          agentTrace: data.agentsExecuted,
          timestamp: new Date().toISOString(),
        });

        if (data.targetModule && data.targetModule !== view && data.targetModule !== 'landing') {
          setView(data.targetModule);
        } else if (data.commandAction === 'show-last-report') {
          setView('crop-doctor');
        } else if (data.commandAction === 'show-crops') {
          setView('dashboard');
        }

        voice.speak(nextLang === 'te' ? data.replyTe : data.replyEn, nextLang, () => {
          if (voice.autoListenAfterReply && voice.micSupported && voice.micPermissionStatus === 'granted') {
            window.setTimeout(() => {
              if (transcriptHandlerRef.current) {
                voice.startListening(transcriptHandlerRef.current, nextLang);
              }
            }, 350);
          }
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'AI service is temporarily unavailable.';
        voice.setErrorMessage(msg);
        voice.setVoiceState('error');
        store.addMessage({
          id: `m-err-${Date.now()}`,
          role: 'assistant',
          language: store.language,
          originalText: msg,
          timestamp: new Date().toISOString(),
        });
      }
    },
    [store, view, voice]
  );

  transcriptHandlerRef.current = handleGlobalTranscript;

  const handleStartGlobalListen = useCallback(() => {
    voice.startListening(handleGlobalTranscript, store.language);
  }, [handleGlobalTranscript, store.language, voice]);

  const handlePauseToggle = useCallback(() => {
    if (voice.isListening) {
      voice.pauseListening();
    } else {
      voice.resumeListening(handleGlobalTranscript);
    }
  }, [handleGlobalTranscript, voice]);

  const diagnosticsModal = micCheckOpen ? (
    <VoiceDiagnosticsPanel
      variant="modal"
      language={store.language}
      micPermissionStatus={voice.micPermissionStatus}
      micSupported={voice.micSupported}
      mediaDevicesSupported={voice.mediaDevicesSupported}
      speechSynthesisSupported={voice.speechSynthesisSupported}
      isSecureContext={voice.isSecureContext}
      availableTeluguVoice={voice.availableTeluguVoice}
      isTestingMic={voice.isTestingMic}
      micTestLevel={voice.micTestLevel}
      micTestResult={voice.micTestResult}
      micTestMessage={voice.micTestMessage}
      speechRate={voice.speechRate}
      voiceMuted={voice.voiceMuted}
      autoListenAfterReply={voice.autoListenAfterReply}
      onRequestMicTest={voice.requestMicPermission}
      onRefreshPermission={() => {
        voice.refreshMicPermission();
      }}
      onTestSpeaker={handleTestSpeaker}
      onSpeechRateChange={voice.setSpeechRate}
      onToggleMute={voice.toggleMute}
      onToggleAutoListen={voice.toggleAutoListen}
      onRunCommand={(cmd) => {
        setView('voice');
        handleGlobalTranscript(cmd);
      }}
      onClose={() => setMicCheckOpen(false)}
    />
  ) : null;

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          language={store.language}
          onLanguageChange={store.setLanguage}
          onOpenModule={(target) => {
            setView(target);
            setMobileMenuOpen(false);
          }}
          onStartVoice={() => {
            setView('voice');
            voice.speak(
              store.language === 'te'
                ? 'నమస్కారం! నేను అగ్రిమిత్ర AI. మీ పంట లేదా వ్యవసాయ ప్రశ్నను మాట్లాడండి.'
                : 'Welcome to AgriMitra AI. Tap the microphone and speak in Telugu or English.',
              store.language
            );
          }}
        />
        <FloatingVoiceDock
          voiceState={voice.voiceState}
          isListening={voice.isListening}
          isSpeaking={voice.isSpeaking}
          language={store.language}
          interimTranscript={voice.interimTranscript}
          micPermissionStatus={voice.micPermissionStatus}
          voiceMuted={voice.voiceMuted}
          onStartListen={() => {
            setView('voice');
            handleStartGlobalListen();
          }}
          onStopListen={voice.stopListening}
          onStopSpeaking={voice.stopSpeaking}
          onRepeat={voice.repeatLast}
          onToggleMute={voice.toggleMute}
          onOpenMicCheck={() => setMicCheckOpen(true)}
          canRepeat={Boolean(voice.lastSpokenText)}
          onDemoCommand={(cmd) => {
            setView('voice');
            handleGlobalTranscript(cmd);
          }}
        />
        {diagnosticsModal}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#112217] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-[#e1efe3] sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-[#e1efe3] flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setView('landing')}
            className="flex items-center gap-2.5 text-base font-bold text-[#113b22] cursor-pointer whitespace-nowrap"
          >
            <span className="w-8 h-8 rounded-lg bg-[#14532d] text-[#fef08a] flex items-center justify-center">
              <Sprout className="w-5 h-5" />
            </span>
            <span>AgriMitra AI</span>
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#e7f6ea] text-[#14532d] font-semibold'
                    : 'text-[#365140] hover:bg-[#f4faf5] hover:text-[#113b22]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{te ? item.labelTe : item.labelEn}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#e1efe3] space-y-3">
          <div>
            <p className="text-[11px] font-medium text-[#4b6352] mb-1.5">Active Demo Role</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#f4faf5] rounded-lg border border-[#dceee0]">
              {(['farmer', 'buyer', 'admin'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    store.setRole(role);
                    if (role === 'admin') setView('admin');
                    if (role === 'buyer') setView('market');
                    if (role === 'farmer') setView('dashboard');
                  }}
                  className={`py-1.5 text-[11px] font-semibold capitalize rounded-md cursor-pointer ${
                    store.role === role ? 'bg-white text-[#14532d] shadow-sm' : 'text-[#4b6352]'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setView('landing')}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium text-[#365140] hover:bg-[#f4faf5] cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>{te ? 'హోమ్ పేజీ' : 'Back to Home'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Workspace Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-[#e1efe3] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#113b22] hover:bg-[#f4faf5] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-semibold text-[#113b22] truncate">
              {NAV_ITEMS.find((i) => i.id === view)?.[te ? 'labelTe' : 'labelEn'] || 'AgriMitra AI'}
            </p>
            {store.demoMode && (
              <span className="hidden sm:inline text-xs font-medium text-[#a16207]">
                · DEMO DATA Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMicCheckOpen(true)}
              aria-label="Open microphone check and voice command guide"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                voice.micPermissionStatus === 'denied'
                  ? 'bg-[#fef9c3] border-[#fde047] text-[#854d0e]'
                  : 'bg-[#f4faf5] border-[#d1edd6] text-[#113b22] hover:bg-[#e7f6ea]'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {voice.micPermissionStatus === 'denied'
                  ? te ? 'మైక్ బ్లాక్' : 'Fix Mic'
                  : te ? 'మైక్ చెక్' : 'Mic Check'}
              </span>
            </button>

            <button
              type="button"
              onClick={voice.toggleMute}
              aria-label={voice.voiceMuted ? 'Unmute voice replies' : 'Mute voice replies'}
              className={`p-2 rounded-lg border cursor-pointer ${
                voice.voiceMuted
                  ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                  : 'bg-white border-[#d1edd6] text-[#113b22] hover:bg-[#f4faf5]'
              }`}
            >
              {voice.voiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <div className="inline-flex items-center p-1 bg-[#e7f6ea] rounded-lg border border-[#d1edd6]">
              <button
                type="button"
                onClick={() => store.setLanguage('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  store.language === 'en' ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#365140]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => store.setLanguage('te')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  store.language === 'te' ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#365140]'
                }`}
              >
                తెలుగు
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-xl">
              <div className="h-16 px-4 border-b border-[#e1efe3] flex items-center justify-between">
                <span className="font-bold text-[#113b22]">AgriMitra AI</span>
                <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-2 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setView(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium cursor-pointer ${
                        view === item.id ? 'bg-[#e7f6ea] text-[#14532d] font-semibold' : 'text-[#365140]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{te ? item.labelTe : item.labelEn}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto pb-28">
          {view === 'dashboard' && (
            <FarmerDashboard
              language={store.language}
              userProfile={store.userProfile}
              cropScans={store.cropScans}
              listings={store.listings}
              waterReports={store.waterReports}
              latestWeather={store.weatherHistory[0] || null}
              notifications={store.notifications}
              recentAgents={store.agentLogs}
              voiceState={voice.voiceState}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isPaused={voice.isPaused}
              interimTranscript={voice.interimTranscript}
              errorMessage={voice.errorMessage}
              waveformLevels={voice.waveformLevels}
              micPermissionStatus={voice.micPermissionStatus}
              isTestingMic={voice.isTestingMic}
              canRepeat={Boolean(voice.lastSpokenText)}
              onStartListen={handleStartGlobalListen}
              onStopListen={voice.stopListening}
              onPauseToggle={handlePauseToggle}
              onStopSpeaking={voice.stopSpeaking}
              onRepeat={voice.repeatLast}
              onOpenMicCheck={() => setMicCheckOpen(true)}
              onSpeak={voice.speak}
              onNavigate={setView}
              onDemoCommand={handleGlobalTranscript}
            />
          )}

          {view === 'voice' && (
            <MultiVoiceModule
              language={store.language}
              messages={store.messages}
              recentAgents={store.agentLogs}
              voiceState={voice.voiceState}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isPaused={voice.isPaused}
              interimTranscript={voice.interimTranscript}
              errorMessage={voice.errorMessage}
              waveformLevels={voice.waveformLevels}
              canRepeat={Boolean(voice.lastSpokenText)}
              micPermissionStatus={voice.micPermissionStatus}
              micSupported={voice.micSupported}
              mediaDevicesSupported={voice.mediaDevicesSupported}
              speechSynthesisSupported={voice.speechSynthesisSupported}
              isSecureContext={voice.isSecureContext}
              availableTeluguVoice={voice.availableTeluguVoice}
              isTestingMic={voice.isTestingMic}
              micTestLevel={voice.micTestLevel}
              micTestResult={voice.micTestResult}
              micTestMessage={voice.micTestMessage}
              speechRate={voice.speechRate}
              voiceMuted={voice.voiceMuted}
              autoListenAfterReply={voice.autoListenAfterReply}
              onRequestMicTest={voice.requestMicPermission}
              onRefreshPermission={() => {
                voice.refreshMicPermission();
              }}
              onTestSpeaker={handleTestSpeaker}
              onSpeechRateChange={voice.setSpeechRate}
              onToggleMute={voice.toggleMute}
              onToggleAutoListen={voice.toggleAutoListen}
              onOpenMicCheck={() => setMicCheckOpen(true)}
              onStartListen={handleStartGlobalListen}
              onStopListen={voice.stopListening}
              onPauseToggle={handlePauseToggle}
              onStopSpeaking={voice.stopSpeaking}
              onRepeat={voice.repeatLast}
              onSpeakText={voice.speak}
              onClearConversation={store.clearMessages}
              onLanguageChange={store.setLanguage}
              onProcessTranscript={handleGlobalTranscript}
              onNavigate={setView}
            />
          )}

          {view === 'crop-doctor' && (
            <AgriDoctorModule
              language={store.language}
              scans={store.cropScans}
              isListening={voice.isListening}
              onStartVoiceStep={(cb) => voice.startListening(cb, store.language)}
              onStopListening={voice.stopListening}
              onSpeak={voice.speak}
              onSaveScan={store.addCropScan}
              onLogAgents={store.appendAgentLogs}
              userId={store.userProfile.userId}
            />
          )}

          {view === 'market' && (
            <RythuMarketModule
              language={store.language}
              marketAccount={store.marketAccount}
              marketAccounts={store.marketAccounts}
              listings={store.listings}
              inquiries={store.inquiries}
              isListening={voice.isListening}
              onStartVoiceStep={(cb) => voice.startListening(cb, store.language)}
              onStopListening={voice.stopListening}
              onSpeak={voice.speak}
              onLoginAccount={store.loginMarketAccount}
              onLogoutAccount={store.logoutMarketAccount}
              onRegisterAccount={store.registerMarketAccount}
              onAddListing={store.addListing}
              onAddInquiry={store.addInquiry}
              onAddChatMessage={store.addInquiryChatMessage}
              onLogAgents={store.appendAgentLogs}
            />
          )}

          {view === 'schemes' && (
            <RythuMitraModule
              language={store.language}
              userProfile={store.userProfile}
              isListening={voice.isListening}
              onStartVoiceStep={(cb) => voice.startListening(cb, store.language)}
              onStopListening={voice.stopListening}
              onSpeak={voice.speak}
              onLogAgents={store.appendAgentLogs}
            />
          )}

          {view === 'weather' && (
            <WeatherModule
              language={store.language}
              defaultLocation={store.userProfile.district || 'Vijayawada'}
              cropName={store.userProfile.primaryCrops[0] || 'Tomato'}
              isListening={voice.isListening}
              onStartVoiceStep={(cb) => voice.startListening(cb, store.language)}
              onStopListening={voice.stopListening}
              onSpeak={voice.speak}
              onSaveWeather={store.addWeatherReport}
              onLogAgents={store.appendAgentLogs}
            />
          )}

          {view === 'water' && (
            <WaterManagementModule
              language={store.language}
              reports={store.waterReports}
              isListening={voice.isListening}
              onStartVoiceStep={(cb) => voice.startListening(cb, store.language)}
              onStopListening={voice.stopListening}
              onSpeak={voice.speak}
              onSaveReport={store.addWaterReport}
              onLogAgents={store.appendAgentLogs}
              userId={store.userProfile.userId}
            />
          )}

          {view === 'admin' && (
            <AdminConsole
              language={store.language}
              agentLogs={store.agentLogs}
              cropScans={store.cropScans}
              listings={store.listings}
              onToggleFlagLog={store.toggleFlagAgentLog}
              onToggleFlagScan={store.toggleFlagScan}
              onResetDemoData={store.resetDemoData}
            />
          )}
        </main>
      </div>

      <FloatingVoiceDock
        voiceState={voice.voiceState}
        isListening={voice.isListening}
        isSpeaking={voice.isSpeaking}
        language={store.language}
        interimTranscript={voice.interimTranscript}
        micPermissionStatus={voice.micPermissionStatus}
        voiceMuted={voice.voiceMuted}
        onStartListen={handleStartGlobalListen}
        onStopListen={voice.stopListening}
        onStopSpeaking={voice.stopSpeaking}
        onRepeat={voice.repeatLast}
        onToggleMute={voice.toggleMute}
        onOpenMicCheck={() => setMicCheckOpen(true)}
        canRepeat={Boolean(voice.lastSpokenText)}
        onDemoCommand={handleGlobalTranscript}
      />
      {diagnosticsModal}
    </div>
  );
}
