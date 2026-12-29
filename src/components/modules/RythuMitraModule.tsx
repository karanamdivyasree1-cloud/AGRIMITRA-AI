import { ExternalLink, FileCheck2, Mic, Square, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { GOVERNMENT_SCHEMES } from '../../data/schemes';
import type { AgentLog, GovernmentScheme, Language, UserProfile } from '../../types';

interface RythuMitraModuleProps {
  language: Language;
  userProfile: UserProfile;
  isListening: boolean;
  onStartVoiceStep: (callback: (spoken: string) => void) => void;
  onStopListening: () => void;
  onSpeak: (text: string, lang?: Language, onEnd?: () => void) => void;
  onLogAgents: (logs: AgentLog[]) => void;
}

interface SchemeIntake {
  name: string;
  state: string;
  district: string;
  village: string;
  landholdingCategory: string;
  cropType: string;
  farmingType: string;
}

const QUESTIONS: Array<{ key: keyof SchemeIntake; labelEn: string; labelTe: string; askEn: string; askTe: string }> = [
  { key: 'state', labelEn: 'State', labelTe: 'రాష్ట్రం', askEn: 'Which state is your farm in?', askTe: 'మీ పొలం ఏ రాష్ట్రంలో ఉంది?' },
  { key: 'district', labelEn: 'District', labelTe: 'జిల్లా', askEn: 'Which district is your farm in?', askTe: 'మీ పొలం ఏ జిల్లాలో ఉంది?' },
  { key: 'village', labelEn: 'Village', labelTe: 'గ్రామం', askEn: 'What is your village name?', askTe: 'మీ గ్రామం పేరు ఏమిటి?' },
  { key: 'landholdingCategory', labelEn: 'Landholding category', labelTe: 'భూమి వర్గం', askEn: 'Are you a small, marginal, medium, or tenant farmer?', askTe: 'మీరు చిన్న, సన్నకారు, మధ్యతరగతి లేదా కౌలు రైతా?' },
  { key: 'cropType', labelEn: 'Crop type', labelTe: 'పంట రకం', askEn: 'Which crop do you grow?', askTe: 'మీరు ఏ పంట పండిస్తున్నారు?' },
  { key: 'farmingType', labelEn: 'Farming type', labelTe: 'వ్యవసాయ విధానం', askEn: 'Is your farm irrigated, rain-fed, or horticulture?', askTe: 'మీ పొలం నీటిపారుదల, వర్షాధారం లేదా ఉద్యానవన సాగా?' },
];

export function RythuMitraModule({
  language,
  userProfile,
  isListening,
  onStartVoiceStep,
  onStopListening,
  onSpeak,
  onLogAgents,
}: RythuMitraModuleProps) {
  const te = language === 'te';
  const [intake, setIntake] = useState<SchemeIntake>({
    name: userProfile.name,
    state: userProfile.state || '',
    district: userProfile.district || '',
    village: userProfile.village || '',
    landholdingCategory: userProfile.landholdingCategory || '',
    cropType: userProfile.primaryCrops[0] || '',
    farmingType: userProfile.farmingType || '',
  });
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [schemes, setSchemes] = useState<GovernmentScheme[]>(GOVERNMENT_SCHEMES.slice(0, 6));
  const [summaryEn, setSummaryEn] = useState('Showing verified central and state schemes from our curated knowledge base. Speak your farm details to personalize results.');
  const [summaryTe, setSummaryTe] = useState('కేంద్ర మరియు రాష్ట్ర ప్రభుత్వ పథకాల ప్రాథమిక జాబితా చూపించబడుతోంది. మీ పొలం వివరాలను మాటలతో చెప్పి అనుకూలమైన పథకాలను చూడండి.');
  const [loading, setLoading] = useState(false);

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

  const handleMatchSchemes = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/schemes/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: intake, language }),
      });
      const data = await res.json();
      if (data.agentsExecuted) onLogAgents(data.agentsExecuted);
      if (Array.isArray(data.schemes)) setSchemes(data.schemes);
      if (data.explanationEn) setSummaryEn(data.explanationEn);
      if (data.explanationTe) setSummaryTe(data.explanationTe);
      onSpeak(te ? data.explanationTe || summaryTe : data.explanationEn || summaryEn, language);
    } catch {
      onSpeak(te ? summaryTe : summaryEn, language);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#166534]">
          {te ? 'మాడ్యూల్ 04 · ప్రభుత్వ పథకాలు' : 'Module 04 · Government Agriculture Scheme Assistant'}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a2917]">
          {te ? 'రైతు మిత్ర AI' : 'Rythu Mitra AI'}
        </h1>
        <p className="mt-1 text-sm text-[#3f5a49]">
          {te
            ? 'అర్హత హామీ ఇవ్వబడదు — చివరి వివరాలను అధికారిక ప్రభుత్వ పోర్టల్‌లో ధృవీకరించుకోండి.'
            : 'Voice-guided scheme discovery against curated government records. Eligibility is never guaranteed — always verify on official portals.'}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Voice Intake */}
        <div className="lg:col-span-4 bg-white border border-[#dceee0] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0a2917]">
              {te ? 'మాటలతో రైతు వివరాలు' : 'Spoken Farmer Profile'}
            </h2>
            <button
              type="button"
              onClick={() =>
                setIntake({
                  name: 'Ramesh Babu',
                  state: 'Andhra Pradesh',
                  district: 'Guntur',
                  village: 'Mangalagiri',
                  landholdingCategory: 'Small farmer',
                  cropType: 'Rice',
                  farmingType: 'Irrigated',
                })
              }
              className="text-[11px] font-semibold text-[#166534] hover:underline cursor-pointer"
            >
              {te ? 'AP వరి డెమో' : 'Load AP Rice demo'}
            </button>
          </div>

          <div className="space-y-2">
            {QUESTIONS.map((q, idx) => {
              const active = activeIdx === idx && isListening;
              return (
                <div
                  key={q.key}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    active ? 'bg-[#e7f6ea] border-[#15803d]' : 'bg-[#f8faf8] border-[#e1efe3]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#4b6352]">{te ? q.labelTe : q.labelEn}</p>
                    <p className="text-xs font-semibold text-[#0a2917] truncate">
                      {intake[q.key] || (te ? 'మాట్లాడండి...' : 'Tap mic to speak')}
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

          <button
            type="button"
            onClick={handleMatchSchemes}
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer min-h-[44px]"
          >
            {loading ? (te ? 'పథకాలు పరిశీలిస్తోంది...' : 'Matching schemes...') : te ? 'పథకాలను చూపించు' : 'Find Relevant Schemes'}
          </button>
        </div>

        {/* Right: Matched Scheme Cards */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-[#f4faf5] border border-[#d1edd6] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#1f3a29] flex-1 min-w-[200px]">
              {te ? summaryTe : summaryEn}
            </p>
            <button
              type="button"
              onClick={() => onSpeak(te ? summaryTe : summaryEn, language)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#fef9c3] hover:bg-[#fde047] text-[#113b22] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{te ? 'వినండి' : 'Read Aloud'}</span>
            </button>
          </div>

          {schemes.map((scheme) => (
            <div key={scheme.schemeId} className="bg-white border border-[#dceee0] rounded-2xl p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#4b6352]">
                    {scheme.stateScope} · Verified {scheme.verifiedAt}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-[#0a2917]">
                    {te ? scheme.schemeNameTe : scheme.schemeName}
                  </h3>
                  <p className="text-xs text-[#3f5a49]">{scheme.department}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSpeak(
                      te
                        ? `${scheme.schemeNameTe}. ప్రయోజనం: ${scheme.benefitsTe}`
                        : `${scheme.schemeName}. Benefit: ${scheme.benefits}`,
                      language
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f4faf5] text-[#14532d] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{te ? 'చదువు' : 'Listen'}</span>
                </button>
              </div>

              <p className="text-sm text-[#1f3a29]">{te ? scheme.benefitsTe : scheme.benefits}</p>

              <div className="grid sm:grid-cols-2 gap-4 pt-2 text-xs">
                <div>
                  <p className="font-semibold text-[#113b22] mb-1.5">
                    {te ? 'అర్హత ప్రమాణాలు' : 'Eligibility Criteria'}
                  </p>
                  <ul className="space-y-1 text-[#3f5a49]">
                    {(te ? scheme.eligibilityTe : scheme.eligibility).map((e, i) => (
                      <li key={i}>• {e}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#113b22] mb-1.5">
                    {te ? 'అవసరమైన పత్రాలు' : 'Required Documents'}
                  </p>
                  <ul className="space-y-1 text-[#3f5a49]">
                    {scheme.requiredDocuments.map((d, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <FileCheck2 className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-[#ebf4ec] flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-[#78350f]">{scheme.verificationNote}</p>
                <a
                  href={scheme.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532d] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>{te ? 'అధికారిక పోర్టల్' : 'Official Portal'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
