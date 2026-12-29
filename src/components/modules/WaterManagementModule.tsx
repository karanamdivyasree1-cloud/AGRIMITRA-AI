import { Droplets, Mic, Square, Volume2 } from 'lucide-react';
import { useState } from 'react';
import type { AgentLog, Language, WaterIntake, WaterReport } from '../../types';

interface WaterManagementModuleProps {
  language: Language;
  reports: WaterReport[];
  isListening: boolean;
  onStartVoiceStep: (callback: (spoken: string) => void) => void;
  onStopListening: () => void;
  onSpeak: (text: string, lang?: Language, onEnd?: () => void) => void;
  onSaveReport: (report: WaterReport) => void;
  onLogAgents: (logs: AgentLog[]) => void;
  userId: string;
}

const QUESTIONS: Array<{ key: keyof WaterIntake; labelEn: string; labelTe: string; askEn: string; askTe: string }> = [
  { key: 'cropName', labelEn: 'Crop name', labelTe: 'పంట పేరు', askEn: 'Which crop needs an irrigation plan?', askTe: 'ఏ పంటకు నీటిపారుదల ప్లాన్ కావాలి?' },
  { key: 'soilType', labelEn: 'Soil type', labelTe: 'మట్టి రకం', askEn: 'What soil type do you have?', askTe: 'మీ పొలం ఏ రకమైన మట్టి?' },
  { key: 'farmArea', labelEn: 'Farm area', labelTe: 'పొలం విస్తీర్ణం', askEn: 'How many acres is this plot?', askTe: 'పొలం ఎన్ని ఎకరాలు?' },
  { key: 'growthStage', labelEn: 'Growth stage', labelTe: 'పెరుగుదల దశ', askEn: 'What growth stage is the crop in?', askTe: 'పంట ఏ పెరుగుదల దశలో ఉంది?' },
  { key: 'waterAvailability', labelEn: 'Water availability', labelTe: 'నీటి లభ్యత', askEn: 'How is your borewell, canal, or pond water supply?', askTe: 'మీ బోరుబావి లేదా కాలువ నీటి లభ్యత ఎలా ఉంది?' },
  { key: 'irrigationMethod', labelEn: 'Irrigation method', labelTe: 'నీటిపారుదల పద్ధతి', askEn: 'Do you use drip, sprinkler, or flood irrigation?', askTe: 'మీరు డ్రిప్, స్ప్రింక్లర్ లేదా కాలువ నీటిని వాడుతున్నారా?' },
  { key: 'recentRainfall', labelEn: 'Recent rainfall', labelTe: 'ఇటీవలి వర్షం', askEn: 'Has it rained recently in your area?', askTe: 'మీ ప్రాంతంలో ఇటీవల వర్షం పడిందా?' },
  { key: 'location', labelEn: 'Location', labelTe: 'ప్రాంతం', askEn: 'Which village or district is the field in?', askTe: 'పొలం ఏ గ్రామం లేదా జిల్లాలో ఉంది?' },
  { key: 'observedSoilMoisture', labelEn: 'Observed soil moisture', labelTe: 'గమనించిన మట్టి తేమ', askEn: 'When you touch the soil, does it feel dry, moist, or wet?', askTe: 'మట్టిని తాకినప్పుడు పొడిగా, తేమగా లేదా తడిగా ఉందా?' },
];

export function WaterManagementModule({
  language,
  reports,
  isListening,
  onStartVoiceStep,
  onStopListening,
  onSpeak,
  onSaveReport,
  onLogAgents,
  userId,
}: WaterManagementModuleProps) {
  const te = language === 'te';
  const [intake, setIntake] = useState<WaterIntake>({
    cropName: '',
    soilType: '',
    farmArea: '',
    growthStage: '',
    waterAvailability: '',
    irrigationMethod: '',
    recentRainfall: '',
    location: '',
    observedSoilMoisture: '',
  });
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<WaterReport | null>(reports[0] || null);

  const handleAsk = (idx: number) => {
    const q = QUESTIONS[idx];
    setActiveIdx(idx);
    onSpeak(te ? q.askTe : q.askEn, language, () => {
      onStartVoiceStep((spoken) => {
        setIntake((prev) => ({ ...prev, [q.key]: spoken }));
        setActiveIdx(null);
      });
    });
  };

  const handleGenerate = async () => {
    setError(null);
    if (!intake.cropName || !intake.location) {
      setError(te ? 'దయచేసి కనీసం పంట పేరు మరియు ప్రాంతాన్ని మాట్లాడి చెప్పండి.' : 'Please speak at least your crop name and location first.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/water/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intake, language }),
      });
      const data = await res.json();
      if (data.agentsExecuted) onLogAgents(data.agentsExecuted);
      if (!res.ok) throw new Error(data.error || 'Water plan failed');

      const newReport: WaterReport = {
        reportId: `WATER-${Date.now().toString().slice(-5)}`,
        userId,
        intake: { ...intake },
        rainfallContext: data.rainfallContext || '',
        guidance: data.guidance,
        createdAt: new Date().toISOString(),
        isDemo: false,
      };
      onSaveReport(newReport);
      setActiveReport(newReport);
      onSpeak(te ? newReport.guidance.summaryTe : newReport.guidance.summaryEn, language);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate irrigation guidance.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#166534]">
          {te ? 'మాడ్యూల్ 06 · స్మార్ట్ నీటి నిర్వహణ' : 'Module 06 · Smart Water Management Agent'}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a2917]">
          {te ? 'నీటి నిర్వహణ AI' : 'Water Management AI'}
        </h1>
        <p className="mt-1 text-sm text-[#3f5a49]">
          {te
            ? 'లైవ్ వర్ష సూచన మరియు మీ పొలం వివరాలను బట్టి నీటిపారుదల సలహాలు. సెన్సార్ లేకుండా ఖచ్చితమైన తేమ కొలత అని చెప్పబడదు.'
            : 'Combines live rainfall forecasts with your spoken farm observations. Never fabricates live sensor readings or exact litre amounts.'}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#dceee0] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0a2917]">
              {te ? 'మాటలతో పొలం & నీటి వివరాలు' : 'Voice-Collected Field Details'}
            </h2>
            <button
              type="button"
              onClick={() =>
                setIntake({
                  cropName: 'Tomato',
                  soilType: 'Red loamy soil',
                  farmArea: '2 acres',
                  growthStage: 'Flowering',
                  waterAvailability: 'Moderate borewell',
                  irrigationMethod: 'Drip irrigation',
                  recentRainfall: 'Dry for 5 days',
                  location: 'Vijayawada',
                  observedSoilMoisture: 'Top 2 inches feel dry',
                })
              }
              className="text-[11px] font-semibold text-[#166534] hover:underline cursor-pointer"
            >
              {te ? 'డెమో వివరాలు నింపు' : 'Fill demo speech'}
            </button>
          </div>

          <div className="grid sm:grid-cols-1 gap-2 max-h-[420px] overflow-y-auto pr-1">
            {QUESTIONS.map((q, idx) => {
              const active = activeIdx === idx && isListening;
              return (
                <div
                  key={q.key}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                    active ? 'bg-[#e7f6ea] border-[#15803d]' : 'bg-[#f8faf8] border-[#e1efe3]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#4b6352]">{te ? q.labelTe : q.labelEn}</p>
                    <p className="text-xs font-semibold text-[#0a2917] truncate">
                      {intake[q.key] || (te ? q.askTe : q.askEn)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => (active ? onStopListening() : handleAsk(idx))}
                    aria-label={`Speak ${q.labelEn}`}
                    className={`p-2 rounded-lg text-white shrink-0 cursor-pointer ${
                      active ? 'bg-[#15803d]' : 'bg-[#14532d] hover:bg-[#166534]'
                    }`}
                  >
                    {active ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>

          {error && <p className="text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg p-2.5">{error}</p>}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer min-h-[46px]"
          >
            {loading ? (te ? 'నీటిపారుదల ప్లాన్ తయారవుతోంది...' : 'Building rainfall-aware plan...') : te ? 'నీటిపారుదల ప్లాన్ రూపొందించు' : 'Generate Irrigation Guidance'}
          </button>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {activeReport ? (
            <div className="bg-white border border-[#dceee0] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#ebf4ec]">
                <div>
                  <p className="text-xs font-medium text-[#4b6352]">
                    {activeReport.isDemo ? 'DEMO DATA · ' : ''}
                    {activeReport.intake.cropName} · {activeReport.intake.soilType} · {activeReport.intake.location}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#0a2917]">
                    {te ? 'నీటిపారుదల మార్గదర్శక నివేదిక' : 'Irrigation Management Plan'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onSpeak(te ? activeReport.guidance.summaryTe : activeReport.guidance.summaryEn, language)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#fef9c3] hover:bg-[#fde047] text-[#113b22] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{te ? 'వినిపించు' : 'Read Plan Aloud'}</span>
                </button>
              </div>

              <p className="text-sm text-[#1f3a29] leading-relaxed">{activeReport.guidance.waterManagementSummary}</p>

              <div className="bg-[#f4faf5] border border-[#dceee0] rounded-xl p-4">
                <p className="text-xs font-bold text-[#14532d] flex items-center gap-1.5">
                  <Droplets className="w-4 h-4" />
                  <span>{te ? 'వర్ష సూచనల పరిశీలన' : 'Rainfall Considerations'}</span>
                </p>
                <p className="mt-1.5 text-xs text-[#2f4938]">{activeReport.guidance.rainfallConsiderations}</p>
                {activeReport.rainfallContext && (
                  <p className="mt-1.5 text-[11px] text-[#4b6352]">{activeReport.rainfallContext}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="border border-[#e1efe3] rounded-xl p-4">
                  <h3 className="font-bold text-[#0a2917] mb-2">{te ? 'నీటిపారుదల సమయాలు' : 'Timing Suggestions'}</h3>
                  <ul className="space-y-1.5 text-[#3f5a49]">
                    {activeReport.guidance.irrigationTiming.map((t, i) => <li key={i}>• {t}</li>)}
                  </ul>
                </div>
                <div className="border border-[#e1efe3] rounded-xl p-4">
                  <h3 className="font-bold text-[#0a2917] mb-2">{te ? 'నీటి ఆదా పద్ధతులు' : 'Conservation Methods'}</h3>
                  <ul className="space-y-1.5 text-[#3f5a49]">
                    {activeReport.guidance.waterConservationMethods.map((c, i) => <li key={i}>• {c}</li>)}
                  </ul>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-[#f8faf8] rounded-xl p-4">
                  <h3 className="font-bold text-[#0a2917] mb-1.5">{te ? 'డ్రిప్ సేద్యం సూచనలు' : 'Drip Irrigation Guidance'}</h3>
                  <p className="text-[#3f5a49]">{activeReport.guidance.dripGuidance}</p>
                </div>
                <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4">
                  <h3 className="font-bold text-[#92400e] mb-1.5">{te ? 'తేమ పరిశీలన & పరిమితులు' : 'Soil Moisture & Uncertainty'}</h3>
                  <p className="text-[#78350f]">{activeReport.guidance.assumptionsAndUncertainty}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#dceee0] rounded-2xl p-10 text-center text-sm text-[#4b6352]">
              No water report yet. Speak your field details to generate one.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
