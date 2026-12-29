import {
  ArrowRight,
  CloudSun,
  Droplets,
  Landmark,
  Leaf,
  Mic,
  Phone,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import { APP_IMAGES } from '../data/assets';
import type { AppView, Language } from '../types';
import { ResilientImage } from './ResilientImage';

interface LandingPageProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenModule: (view: AppView) => void;
  onStartVoice: () => void;
}

const MODULES: Array<{
  id: AppView;
  num: string;
  titleEn: string;
  titleTe: string;
  descEn: string;
  descTe: string;
  commandEn: string;
  commandTe: string;
  icon: typeof Mic;
  image?: string;
}> = [
  {
    id: 'voice',
    num: '01',
    titleEn: 'Multi Voice AI Assistant',
    titleTe: 'మల్టీ వాయిస్ AI సహాయకుడు',
    descEn: 'Speak naturally in Telugu or English for instant translation, intent routing, and spoken agricultural answers.',
    descTe: 'తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి — వెంటనే అనువాదం మరియు మాట్లాడే సమాధానాలు పొందండి.',
    commandEn: '“Naaku tomato pantalo samasya undi”',
    commandTe: '“నాకు టమాటా పంటలో సమస్య ఉంది”',
    icon: Mic,
    image: APP_IMAGES.farmerPortrait,
  },
  {
    id: 'crop-doctor',
    num: '02',
    titleEn: 'AgriDoctor AI',
    titleTe: 'అగ్రిడాక్టర్ AI',
    descEn: 'Capture or upload a crop photo and answer five spoken questions for a preliminary multimodal health screening.',
    descTe: 'పంట ఫోటో తీసి లేదా అప్‌లోడ్ చేసి, ఐదు ప్రశ్నలకు మాట్లాడి ప్రాథమిక నివేదిక పొందండి.',
    commandEn: '“Open crop doctor”',
    commandTe: '“క్రాప్ డాక్టర్ తెరువు”',
    icon: Stethoscope,
    image: APP_IMAGES.cropDoctorLeaf,
  },
  {
    id: 'market',
    num: '03',
    titleEn: 'Rythu Market AI',
    titleTe: 'రైతు మార్కెట్ AI',
    descEn: 'List harvested crops, filter buyer demand, submit offers, and reply to inquiries entirely through voice.',
    descTe: 'టైప్ చేయకుండానే మాటలతోనే పంట అమ్మకాలు, ఆఫర్లు మరియు కొనుగోలుదారుల సంప్రదింపులు.',
    commandEn: '“Help me sell tomatoes”',
    commandTe: '“టమాటాలు అమ్మడానికి సహాయం చేయి”',
    icon: ShoppingBasket,
    image: APP_IMAGES.marketProduce,
  },
  {
    id: 'schemes',
    num: '04',
    titleEn: 'Rythu Mitra AI',
    titleTe: 'రైతు మిత్ర AI',
    descEn: 'Discover relevant central and state government schemes with verified official links and spoken step-by-step guidance.',
    descTe: 'కేంద్ర మరియు రాష్ట్ర ప్రభుత్వ పథకాల అర్హత, పత్రాలు మరియు అధికారిక లింక్‌లను వినండి.',
    commandEn: '“Find government schemes”',
    commandTe: '“ప్రభుత్వ పథకాలు చూపించు”',
    icon: Landmark,
  },
  {
    id: 'weather',
    num: '05',
    titleEn: 'Weather Intelligence',
    titleTe: 'వాతావరణ సమాచారం',
    descEn: 'Live location-based forecasts, rain alerts, and crop-aware precautions read aloud via Open-Meteo data.',
    descTe: 'మీ ప్రాంతం ఆధారంగా లైవ్ వాతావరణం, వర్ష సూచనలు మరియు పంట జాగ్రత్తలను వినండి.',
    commandEn: '“Show weather in Vijayawada”',
    commandTe: '“విజయవాడ వాతావరణం చెప్పు”',
    icon: CloudSun,
  },
  {
    id: 'water',
    num: '06',
    titleEn: 'Water Management AI',
    titleTe: 'నీటి నిర్వహణ AI',
    descEn: 'Combine spoken soil and crop observations with live rainfall forecasts for practical irrigation timing and conservation.',
    descTe: 'మట్టి, పంట మరియు వర్ష సూచనలను బట్టి ఆచరణాత్మక నీటిపారుదల మరియు డ్రిప్ సూచనలు.',
    commandEn: '“Plan irrigation”',
    commandTe: '“నీటిపారుదల ప్లాన్ చేయి”',
    icon: Droplets,
    image: APP_IMAGES.irrigationDrip,
  },
];

export function LandingPage({
  language,
  onLanguageChange,
  onOpenModule,
  onStartVoice,
}: LandingPageProps) {
  const te = language === 'te';

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#112217] flex flex-col">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/92 backdrop-blur-md border-b border-[#e1efe3]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => onOpenModule('landing')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#113b22] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-[#14532d] text-[#fef08a] flex items-center justify-center">
              <Sprout className="w-5 h-5" />
            </span>
            <span>AgriMitra AI</span>
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#365140]">
            <a href="#modules" className="hover:text-[#14532d] transition-colors whitespace-nowrap shrink-0">
              {te ? 'మాడ్యూల్స్' : 'Modules'}
            </a>
            <a href="#how-it-works" className="hover:text-[#14532d] transition-colors whitespace-nowrap shrink-0">
              {te ? 'ఎలా పనిచేస్తుంది' : 'How It Works'}
            </a>
            <a href="#benefits" className="hover:text-[#14532d] transition-colors whitespace-nowrap shrink-0">
              {te ? 'ప్రయోజనాలు' : 'Benefits'}
            </a>
            <a href="#contact" className="hover:text-[#14532d] transition-colors whitespace-nowrap shrink-0">
              {te ? 'సంప్రదించండి' : 'Contact'}
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onStartVoice}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#14532d] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>{te ? 'వాయిస్ సహాయకుడు' : 'Start Voice Assistant'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
          {/* Language segmented switch placed below header per contract */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <p className="text-xs font-medium text-[#365140] tracking-normal">
              {te ? 'తెలివైన వ్యవసాయం · మంచి నిర్ణయాలు · ఉజ్వల భవిష్యత్తు' : 'Smart Farming · Better Decisions · Better Future'}
            </p>
            <div className="inline-flex items-center p-1 bg-[#e7f6ea] rounded-lg border border-[#d1edd6]" role="group" aria-label="Language selection">
              <button
                type="button"
                onClick={() => onLanguageChange('en')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#365140] hover:text-[#113b22]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange('te')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === 'te' ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#365140] hover:text-[#113b22]'
                }`}
              >
                తెలుగు
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <h1 className="text-[clamp(2.4rem,4.5vw,3.9rem)] font-bold leading-[1.08] tracking-tight text-[#0a2917]">
                {te ? 'మీ మాట. మీ పొలం.' : 'Your Voice. Your Farm.'}
              </h1>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#334d3d] max-w-xl">
                {te
                  ? 'మీ తెలివైన వ్యవసాయ సహాయకుడు. పంట సలహాలు, వ్యాధుల పరిశీలన, మార్కెట్ సహాయం, ప్రభుత్వ పథకాలు మరియు వాతావరణ సమాచారం కోసం తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి.'
                  : 'Your intelligent agricultural assistant. Speak in Telugu or English to get farming guidance, crop insights, market support and weather updates.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onStartVoice}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-sm sm:text-base font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
                >
                  <Mic className="w-5 h-5 text-[#fde047]" />
                  <span>{te ? 'వాయిస్ అసిస్టెంట్ ప్రారంభించండి' : 'Start Voice Assistant'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModule('dashboard')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#f4faf5] border border-[#cfe5d2] text-[#113b22] text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
                >
                  <span>{te ? 'డాష్‌బోర్డ్ తెరవండి' : 'Explore Smart Modules'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-[#dfeee1] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#3f5a49]">
                <span>{te ? 'టైపింగ్ అవసరం లేదు' : 'Zero typing required'}</span>
                <span aria-hidden="true">·</span>
                <span>{te ? 'తెలుగు & ఇంగ్లీష్ వాయిస్' : 'Telugu & English speech'}</span>
                <span aria-hidden="true">·</span>
                <span>{te ? '11 ప్రత్యేక AI ఏజెంట్లు' : '11 coordinated AI agents'}</span>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-2xl overflow-hidden shadow-md border border-[#d6e8d8]">
                <ResilientImage
                  src={APP_IMAGES.heroFarm}
                  alt="Lush green Indian terraced paddy and vegetable farmland at golden hour sunrise"
                  className="w-full h-full object-cover"
                  fallbackTitle="AgriMitra Smart Farmland"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a2917]/82 via-[#0a2917]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <p className="text-xs font-medium text-[#fef08a]">
                    {te ? 'మాట్లాడి పనులు పూర్తి చేయండి' : 'Try saying aloud'}
                  </p>
                  <p className="mt-1 text-base sm:text-lg font-semibold leading-snug">
                    {te
                      ? '“విజయవాడలో రేపు వాతావరణం ఎలా ఉంటుంది?” · “టమాటాలు అమ్మాలి”'
                      : '“Open crop doctor” · “Help me sell tomatoes” · “Plan irrigation”'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip below hero */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-b border-[#dfeee1] py-6">
            <div>
              <p className="text-2xl font-bold text-[#14532d] tabular-nums">6</p>
              <p className="mt-1 text-xs font-medium text-[#3f5a49]">
                {te ? 'వాయిస్ ఆధారిత స్మార్ట్ మాడ్యూల్స్' : 'Voice-first farming modules'}
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#14532d] tabular-nums">11</p>
              <p className="mt-1 text-xs font-medium text-[#3f5a49]">
                {te ? 'ప్రత్యేక మల్టీ-ఏజెంట్ AI వ్యవస్థ' : 'Specialized orchestrated agents'}
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#14532d] tabular-nums">2</p>
              <p className="mt-1 text-xs font-medium text-[#3f5a49]">
                {te ? 'తెలుగు & ఇంగ్లీష్ సహజ సంభాషణ' : 'Languages (Telugu & English)'}
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#14532d] tabular-nums">0</p>
              <p className="mt-1 text-xs font-medium text-[#3f5a49]">
                {te ? 'టైపింగ్ బాక్స్‌లు లేదా మాన్యువల్ ఫారమ్‌లు' : 'Typing boxes or manual forms'}
              </p>
            </div>
          </div>
        </section>

        {/* Six Smart Modules Bento Grid */}
        <section id="modules" className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#166534]">
                {te ? 'స్మార్ట్ మాడ్యూల్స్' : 'Smart Farming Workspace'}
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-bold tracking-tight text-[#0a2917]">
                {te ? 'ఆరు పూర్తి వాయిస్-ఓన్లీ మాడ్యూల్స్' : 'Six modules built for speaking, not typing'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenModule('admin')}
              className="text-sm font-semibold text-[#14532d] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              {te ? 'అడ్మిన్ & ఏజెంట్ల పరిశీలన →' : 'View Admin & Agent Monitor →'}
            </button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onOpenModule(mod.id)}
                  className="group text-left bg-white border border-[#dceee0] hover:border-[#166534]/50 rounded-2xl overflow-hidden transition-colors flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532d]"
                >
                  {mod.image ? (
                    <div className="h-44 w-full overflow-hidden bg-[#e7f6ea]">
                      <ResilientImage
                        src={mod.image}
                        alt={mod.titleEn}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallbackTitle={mod.titleEn}
                      />
                    </div>
                  ) : (
                    <div className="h-44 w-full bg-gradient-to-br from-[#e7f6ea] via-[#f4faf5] to-[#fef9c3]/55 p-6 flex flex-col justify-between">
                      <span className="w-11 h-11 rounded-xl bg-white border border-[#d1edd6] flex items-center justify-center text-[#14532d]">
                        <Icon className="w-5 h-5" />
                      </span>
                      <p className="text-xs font-medium text-[#166534]">
                        {te ? mod.commandTe : mod.commandEn}
                      </p>
                    </div>
                  )}

                  <div className="p-6 flex-1 flex flex-col">
                    <p className="text-xs font-medium text-[#4b6352] tabular-nums">
                      {mod.num}. {te ? 'వాయిస్ మాడ్యూల్' : 'Voice Module'}
                    </p>
                    <h3 className="mt-1.5 text-lg font-bold text-[#0a2917]">
                      {te ? mod.titleTe : mod.titleEn}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#3f5a49] flex-1">
                      {te ? mod.descTe : mod.descEn}
                    </p>
                    <div className="mt-5 pt-4 border-t border-[#ebf4ec] flex items-center justify-between text-xs font-semibold text-[#14532d]">
                      <span>{te ? 'తెరవండి' : 'Open module'}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white border-y border-[#e1efe3] py-16">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-[#166534]">
                {te ? 'పని విధానం' : 'How It Works'}
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#0a2917]">
                {te ? 'నాలుగు సులభమైన దశల్లో వాయిస్ వ్యవసాయ సహాయం' : 'From spoken question to verified farming action'}
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  step: '01',
                  icon: Mic,
                  titleEn: 'Speak in Telugu or English',
                  titleTe: 'తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి',
                  bodyEn: 'Tap the glowing microphone and describe your crop problem, weather need, or market listing.',
                  bodyTe: 'మైక్రోఫోన్ బటన్ నొక్కి మీ పంట సమస్య, వాతావరణం లేదా మార్కెట్ అవసరాన్ని చెప్పండి.',
                },
                {
                  step: '02',
                  icon: Sprout,
                  titleEn: 'AI Orchestrator Routes Agents',
                  titleTe: 'AI ఏజెంట్లను అనుసంధానిస్తుంది',
                  bodyEn: 'Only the needed specialized agents execute — translation, crop vision, live weather, schemes, or water.',
                  bodyTe: 'అవసరమైన ప్రత్యేక ఏజెంట్లు మాత్రమే పనిచేసి ఖచ్చితమైన సమాచారాన్ని సేకరిస్తాయి.',
                },
                {
                  step: '03',
                  icon: ShieldCheck,
                  titleEn: 'Verification & Confirmation',
                  titleTe: 'ధృవీకరణ మరియు నిర్ధారణ',
                  bodyEn: 'Safety checks flag uncertainty, prevent fabricated dosages or prices, and confirm listings aloud.',
                  bodyTe: 'అస్పష్టతను తెలియజేస్తూ, జాబితాలను పోస్ట్ చేసే ముందు మాటలతో నిర్ధారిస్తుంది.',
                },
                {
                  step: '04',
                  icon: Volume2,
                  titleEn: 'Hear & See Results',
                  titleTe: 'ఫలితాలను వినండి మరియు చూడండి',
                  bodyEn: 'Receive natural spoken audio alongside clear visual dashboards, reports, and official links.',
                  bodyTe: 'సహజ స్వరంలో సమాధానంతో పాటు స్పష్టమైన కార్డులు మరియు నివేదికలను చూడండి.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="pt-4 border-t border-[#d1edd6]">
                    <div className="flex items-center justify-between text-[#14532d] mb-4">
                      <span className="text-xs font-mono font-semibold tabular-nums">{item.step}</span>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#0a2917]">
                      {te ? item.titleTe : item.titleEn}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#3f5a49]">
                      {te ? item.bodyTe : item.bodyEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits for Farmers */}
        <section id="benefits" className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-square max-w-md rounded-2xl overflow-hidden border border-[#d6e8d8]">
                <ResilientImage
                  src={APP_IMAGES.farmerPortrait}
                  alt="South Indian farmer speaking with AgriMitra AI on smartphone beside green paddy fields"
                  className="w-full h-full object-cover"
                  fallbackTitle="Built for Indian Farmers"
                />
              </div>
            </div>
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold text-[#166534]">
                {te ? 'రైతులకు ప్రయోజనాలు' : 'Benefits for Farmers'}
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#0a2917]">
                {te ? 'ప్రతి రైతుకూ సులభమైన మరియు నమ్మకమైన సాంకేతికత' : 'Designed for fields, bright daylight, and low typing comfort'}
              </h2>
              <div className="mt-8 grid sm:grid-cols-2 gap-6">
                {[
                  {
                    tEn: 'Accessible to every farmer',
                    tTe: 'అందరికీ సులభం',
                    dEn: 'Large touch targets, clear Telugu script, and natural spoken guidance eliminate keyboard barriers.',
                    dTe: 'పెద్ద బటన్లు, స్పష్టమైన తెలుగు మరియు సహజ మాటల వల్ల టైపింగ్ అవసరం ఉండదు.',
                  },
                  {
                    tEn: 'Honest, cautious AI safety',
                    tTe: 'నమ్మకమైన AI భద్రత',
                    dEn: 'No fabricated chemical dosages, fake mandi prices, or guaranteed scheme approvals.',
                    dTe: 'తప్పుడు మందుల మోతాదులు, నకిలీ ధరలు లేదా హామీ లేని పథకాల ప్రచారాలు ఉండవు.',
                  },
                  {
                    tEn: 'Live weather awareness',
                    tTe: 'లైవ్ వాతావరణ అవగాహన',
                    dEn: 'Connects directly to Open-Meteo forecasts and browser GPS for real local rain checks.',
                    dTe: 'Open-Meteo లైవ్ వాతావరణం మరియు GPS ద్వారా నిజమైన వర్షపు సూచనలు.',
                  },
                  {
                    tEn: 'Transparent demo mode',
                    tTe: 'స్పష్టమైన డెమో మోడ్',
                    dEn: 'Hackathon sample records are always labeled DEMO DATA while AI calls execute live on the backend.',
                    dTe: 'సమాచార నమూనాలను DEMO DATA అని స్పష్టంగా చూపుతూ నిజమైన AI ఫలితాలు ఇస్తుంది.',
                  },
                ].map((b) => (
                  <div key={b.tEn} className="bg-white border border-[#dceee0] rounded-xl p-5">
                    <h3 className="text-sm font-bold text-[#0a2917]">{te ? b.tTe : b.tEn}</h3>
                    <p className="mt-1.5 text-sm text-[#3f5a49] leading-relaxed">{te ? b.dTe : b.dEn}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Contact & Footer */}
        <section id="contact" className="bg-[#0a2917] text-white py-12">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div>
              <div className="flex items-center gap-2 text-lg font-bold">
                <Leaf className="w-5 h-5 text-[#fde047]" />
                <span>AgriMitra AI</span>
              </div>
              <p className="mt-2 text-sm text-[#d1edd6] max-w-md">
                {te
                  ? 'వ్యవసాయం మరియు సహకార శాఖ 24 గంటల హ్యాకథాన్ ప్రాజెక్ట్ — రైతులకు వాయిస్ ఆధారిత స్మార్ట్ వ్యవసాయ వేదిక.'
                  : 'Agriculture & Cooperation Department 24-hour Hackathon platform — Voice-only multi-agent assistance for Indian farmers.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 text-sm text-[#d1edd6]">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#fde047]" />
                <span>Kisan Call Centre (India): 1800-180-1551</span>
              </div>
              <button
                type="button"
                onClick={onStartVoice}
                className="px-4 py-2.5 rounded-lg bg-[#eab308] text-[#0a2917] font-semibold text-xs hover:bg-[#fde047] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {te ? 'వాయిస్ అసిస్టెంట్ తెరువు' : 'Launch Voice Workspace'}
              </button>
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-5 sm:px-8 mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs text-[#b6d7bb]">
            <span>© 2026 AgriMitra AI · Smart Farming. Better Decisions. Better Future.</span>
            <span>{te ? 'నిపుణుల సలహా కోసం సమీప రైతు సేవా కేంద్రం లేదా KVK ని సంప్రదించండి.' : 'Always consult your local Rythu Seva Kendra / KVK for critical crop decisions.'}</span>
          </div>
        </section>
      </main>
    </div>
  );
}
