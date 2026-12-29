import {
  Check,
  LogIn,
  LogOut,
  MessageSquare,
  Mic,
  Plus,
  Send,
  ShoppingBasket,
  Square,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { APP_IMAGES } from '../../data/assets';
import type {
  AgentLog,
  Language,
  MarketAccount,
  MarketChatMessage,
  MarketInquiry,
  MarketListing,
} from '../../types';
import { ResilientImage } from '../ResilientImage';

interface RythuMarketModuleProps {
  language: Language;
  marketAccount: MarketAccount | null;
  marketAccounts: MarketAccount[];
  listings: MarketListing[];
  inquiries: MarketInquiry[];
  isListening: boolean;
  onStartVoiceStep: (callback: (spoken: string) => void) => void;
  onStopListening: () => void;
  onSpeak: (text: string, lang?: Language, onEnd?: () => void) => void;
  onLoginAccount: (account: MarketAccount) => void;
  onLogoutAccount: () => void;
  onRegisterAccount: (account: MarketAccount) => void;
  onAddListing: (listing: MarketListing) => void;
  onAddInquiry: (inquiry: MarketInquiry) => void;
  onAddChatMessage: (
    inquiryId: string,
    message: MarketChatMessage,
    statusUpdate?: MarketInquiry['status']
  ) => void;
  onLogAgents: (logs: AgentLog[]) => void;
}

type ListingDraft = {
  farmerName: string;
  cropName: string;
  quantity: string;
  quantityKg: number;
  expectedPrice: number;
  location: string;
  harvestDate: string;
  description: string;
  contactPreference: string;
};

const LISTING_STEPS: Array<{ key: keyof ListingDraft; labelEn: string; labelTe: string; askEn: string; askTe: string }> = [
  { key: 'cropName', labelEn: 'Crop name', labelTe: 'పంట పేరు', askEn: 'Which crop do you want to sell?', askTe: 'మీరు ఏ పంటను అమ్మాలనుకుంటున్నారు?' },
  { key: 'quantity', labelEn: 'Quantity', labelTe: 'పరిమాణం', askEn: 'What quantity do you want to sell?', askTe: 'మీరు ఎంత పరిమాణం అమ్మాలనుకుంటున్నారు?' },
  { key: 'expectedPrice', labelEn: 'Expected price (₹/kg)', labelTe: 'ఆశించిన ధర (₹/కిలో)', askEn: 'What price per kilogram are you expecting?', askTe: 'కిలోకు మీరు ఎంత ధర ఆశిస్తున్నారు?' },
  { key: 'location', labelEn: 'Village / location', labelTe: 'గ్రామం / ప్రాంతం', askEn: 'Which village is the crop available in?', askTe: 'పంట ఏ గ్రామంలో అందుబాటులో ఉంది?' },
  { key: 'harvestDate', labelEn: 'Harvest date', labelTe: 'కోత తేదీ', askEn: 'When will the crop be harvested?', askTe: 'పంట కోత ఎప్పుడు ఉంటుంది?' },
  { key: 'description', labelEn: 'Crop description', labelTe: 'పంట వివరణ', askEn: 'Describe the grade or freshness briefly.', askTe: 'పంట నాణ్యత గురించి క్లుప్తంగా చెప్పండి.' },
];

const QUICK_FARMER_REPLIES: Array<{ en: string; te: string }> = [
  { en: 'Freshly harvested today. Pickup ready tomorrow morning.', te: 'ఈరోజే కోసిన తాజా పంట. రేపు ఉదయం తీసుకెళ్లవచ్చు.' },
  { en: 'Can agree if you take the full quantity.', te: 'మొత్తం పరిమాణం తీసుకుంటే ఆ ధరకు ఇవ్వగలను.' },
  { en: 'Quality is grade-A firm produce, ready in crates.', te: 'నాణ్యమైన ఏ-గ్రేడ్ పంట క్రేట్లలో సిద్ధంగా ఉంది.' },
];

const QUICK_BUYER_REPLIES: Array<{ en: string; te: string }> = [
  { en: 'I can send a pickup vehicle tomorrow at 7 AM.', te: 'రేపు ఉదయం 7 గంటలకు వాహనం పంపగలను.' },
  { en: 'Please confirm final weight and quality grade.', te: 'దయచేసి చివరి బరువు మరియు నాణ్యతను నిర్ధారించండి.' },
  { en: 'Ready to finalize once we confirm price per kg.', te: 'కిలో ధర ఖరారు అయిన వెంటనే ఒప్పందం చేసుకోవడానికి సిద్ధం.' },
];

export function RythuMarketModule({
  language,
  marketAccount,
  marketAccounts,
  listings,
  inquiries,
  isListening,
  onStartVoiceStep,
  onStopListening,
  onSpeak,
  onLoginAccount,
  onLogoutAccount,
  onRegisterAccount,
  onAddListing,
  onAddInquiry,
  onAddChatMessage,
  onLogAgents,
}: RythuMarketModuleProps) {
  const te = language === 'te';
  const [tab, setTab] = useState<'browse' | 'chat' | 'sell'>('browse');
  const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(inquiries[0]?.inquiryId || null);
  const [showSwitcher, setShowSwitcher] = useState(false);

  // Voice-only account registration state
  const [regRole, setRegRole] = useState<'farmer' | 'buyer'>('farmer');
  const [regName, setRegName] = useState('');
  const [regLocation, setRegLocation] = useState('');
  const [regListeningField, setRegListeningField] = useState<'name' | 'location' | null>(null);

  // Voice-only listing draft
  const [draft, setDraft] = useState<ListingDraft>({
    farmerName: marketAccount?.name || '',
    cropName: '',
    quantity: '',
    quantityKg: 0,
    expectedPrice: 0,
    location: marketAccount?.location || '',
    harvestDate: '',
    description: '',
    contactPreference: 'Voice chat via AgriMitra Market',
  });
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);

  // Voice-only buyer filter state
  const [cropFilter, setCropFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [maxPriceFilter, setMaxPriceFilter] = useState<number | null>(null);
  const [filterListening, setFilterListening] = useState(false);
  const [lastPostedId, setLastPostedId] = useState<string | null>(null);

  // Chat composer state
  const [chatListening, setChatListening] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [counterOfferPrice, setCounterOfferPrice] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const selectedInquiry = inquiries.find((inq) => inq.inquiryId === selectedInquiryId) || inquiries[0] || null;

  useEffect(() => {
    if (tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [tab, selectedInquiry?.chatMessages?.length, selectedInquiryId]);

  useEffect(() => {
    if (marketAccount && !draft.farmerName) {
      setDraft((d) => ({ ...d, farmerName: marketAccount.name, location: marketAccount.location }));
    }
  }, [marketAccount, draft.farmerName]);

  const filteredListings = listings.filter((item) => {
    if (cropFilter && !item.cropName.toLowerCase().includes(cropFilter.toLowerCase())) return false;
    if (locationFilter && !item.location.toLowerCase().includes(locationFilter.toLowerCase())) return false;
    if (maxPriceFilter !== null && item.expectedPrice > maxPriceFilter) return false;
    return true;
  });

  const handleRegisterVoice = (field: 'name' | 'location') => {
    setRegListeningField(field);
    const prompt =
      field === 'name'
        ? te ? 'దయచేసి మీ పేరు చెప్పండి.' : 'Please speak your full name.'
        : te ? 'మీ గ్రామం లేదా నగరం పేరు చెప్పండి.' : 'Please speak your village or city.';
    onSpeak(prompt, language, () => {
      onStartVoiceStep((spoken) => {
        if (field === 'name') setRegName(spoken);
        else setRegLocation(spoken);
        setRegListeningField(null);
      });
    });
  };

  const handleCompleteRegistration = () => {
    if (!regName.trim() || !regLocation.trim()) {
      onSpeak(te ? 'దయచేసి మీ పేరు మరియు ప్రాంతాన్ని మాట్లాడి చెప్పండి.' : 'Please speak both your name and village or city first.', language);
      return;
    }
    const account: MarketAccount = {
      accountId: `${regRole}-${Date.now().toString().slice(-5)}`,
      name: regName.trim(),
      role: regRole,
      location: regLocation.trim(),
      language,
      isDemo: false,
    };
    onRegisterAccount(account);
    setRegName('');
    setRegLocation('');
    setShowSwitcher(false);
    onSpeak(
      te
        ? `స్వాగతం ${account.name}! మీరు ${account.role === 'farmer' ? 'రైతు' : 'కొనుగోలుదారు'}గా లాగిన్ అయ్యారు.`
        : `Welcome ${account.name}. You are signed in as a ${account.role} in Rythu Market.`,
      language
    );
  };

  const translateAndSendChat = async (
    inquiry: MarketInquiry,
    text: string,
    offerPriceOverride?: number,
    statusUpdate?: MarketInquiry['status']
  ) => {
    if (!marketAccount || !text.trim()) return;
    setChatSending(true);
    let translatedText: string | undefined;
    let translatedLang: Language | undefined;

    try {
      const res = await fetch('/api/market/translate-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() }),
      });
      if (res.ok) {
        const data = (await res.json()) as { translatedText?: string; translatedLang?: Language };
        translatedText = data.translatedText;
        translatedLang = data.translatedLang;
      }
    } catch {
      // Send original message even if translation service is busy
    }

    const msg: MarketChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      senderRole: marketAccount.role,
      senderId: marketAccount.accountId,
      senderName: marketAccount.name,
      text: text.trim(),
      translatedText,
      translatedLang,
      offerPrice: offerPriceOverride ?? undefined,
      offerQuantity: inquiry.offerQuantity,
      timestamp: new Date().toISOString(),
      viaVoice: true,
    };

    onAddChatMessage(inquiry.inquiryId, msg, statusUpdate);
    setCounterOfferPrice(null);
    setChatSending(false);
    onSpeak(
      te ? 'సందేశం పంపబడింది.' : 'Your message has been sent in the negotiation chat.',
      language
    );
  };

  const handleSpeakChatMessage = () => {
    if (!selectedInquiry) return;
    setChatListening(true);
    onStartVoiceStep((spoken) => {
      setChatListening(false);
      // Extract spoken rupee offer price if mentioned (e.g., "29 rupees" or "₹30")
      const priceMatch = spoken.match(/(?:₹|rs\.?|rupees?|కిలో)\s*(\d{1,4})|(\d{1,4})\s*(?:rs\.?|rupees?|రూపాయలు|\/kg)/i);
      const parsedPrice = priceMatch ? Number(priceMatch[1] || priceMatch[2]) : counterOfferPrice ?? undefined;
      translateAndSendChat(selectedInquiry, spoken, parsedPrice);
    });
  };

  const handleOpenChatForListing = (listing: MarketListing) => {
    if (!marketAccount) return;
    const existing = inquiries.find(
      (i) =>
        i.listingId === listing.listingId &&
        (marketAccount.role === 'farmer' || i.buyerId === marketAccount.accountId)
    );
    if (existing) {
      setSelectedInquiryId(existing.inquiryId);
      setTab('chat');
      return;
    }

    // Create a fresh live negotiation thread for this listing
    const starterText = te
      ? `నమస్కారం ${listing.farmerName} గారు. మీ ${listing.cropName} (${listing.quantity}) గురించి మాట్లాడాలనుకుంటున్నాను.`
      : `Namaskaram ${listing.farmerName}. I would like to discuss your ${listing.cropName} (${listing.quantity}) listing.`;
    const inquiryId = `INQ-${Date.now().toString().slice(-5)}`;
    const newInquiry: MarketInquiry = {
      inquiryId,
      listingId: listing.listingId,
      cropName: listing.cropName,
      buyerId: marketAccount.role === 'buyer' ? marketAccount.accountId : 'demo-buyer-001',
      buyerName: marketAccount.role === 'buyer' ? marketAccount.name : 'Open Buyer Thread',
      farmerId: listing.farmerId,
      farmerName: listing.farmerName,
      offerPrice: listing.expectedPrice,
      offerQuantity: listing.quantity,
      message: starterText,
      chatMessages: [
        {
          id: `chat-start-${Date.now()}`,
          senderRole: marketAccount.role,
          senderId: marketAccount.accountId,
          senderName: marketAccount.name,
          text: starterText,
          offerPrice: listing.expectedPrice,
          offerQuantity: listing.quantity,
          timestamp: new Date().toISOString(),
          viaVoice: true,
        },
      ],
      status: 'pending',
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    onAddInquiry(newInquiry);
    setSelectedInquiryId(inquiryId);
    setTab('chat');
    onSpeak(
      te ? `${listing.cropName} చాట్ తెరవబడింది. మాట్లాడి సందేశం పంపండి.` : `Opened negotiation chat for ${listing.cropName}. Tap Speak Message to reply.`,
      language
    );
  };

  const handleVoiceListingStep = (idx: number) => {
    const step = LISTING_STEPS[idx];
    setActiveStep(idx);
    onSpeak(te ? step.askTe : step.askEn, language, () => {
      onStartVoiceStep(async (spoken) => {
        setActiveStep(null);
        const numMatch = spoken.match(/\d+/);
        if (step.key === 'expectedPrice') {
          setDraft((d) => ({ ...d, expectedPrice: numMatch ? Number(numMatch[0]) : 30 }));
        } else if (step.key === 'quantity') {
          setDraft((d) => ({ ...d, quantity: spoken, quantityKg: numMatch ? Number(numMatch[0]) : 500 }));
        } else {
          setDraft((d) => ({ ...d, [step.key]: spoken }));
        }
        try {
          const res = await fetch('/api/market/extract', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transcript: spoken, mode: 'listing', currentStep: step.key, currentDraft: draft }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.agent) onLogAgents([data.agent]);
            if (data.extracted) {
              setDraft((prev) => ({
                ...prev,
                cropName: String(data.extracted.cropName || prev.cropName),
                quantity: String(data.extracted.quantity || prev.quantity),
                quantityKg: Number(data.extracted.quantityKg || prev.quantityKg || 0),
                expectedPrice: Number(data.extracted.expectedPrice || prev.expectedPrice || 0),
                location: String(data.extracted.location || prev.location),
                harvestDate: String(data.extracted.harvestDate || prev.harvestDate),
                description: String(data.extracted.description || prev.description),
              }));
            }
          }
        } catch {
          // Local spoken value retained
        }
      });
    });
  };

  const handleConfirmPost = () => {
    if (!marketAccount) return;
    if (!draft.cropName || !draft.quantity || !draft.expectedPrice || !draft.location) {
      onSpeak(
        te ? 'దయచేసి పంట పేరు, పరిమాణం, ధర మరియు గ్రామాన్ని మాటలతో చెప్పండి.' : 'Please speak crop name, quantity, expected price, and village first.',
        language
      );
      return;
    }
    const listingId = `MKT-${Date.now().toString().slice(-6)}`;
    onAddListing({
      listingId,
      farmerId: marketAccount.accountId,
      farmerName: marketAccount.name,
      cropName: draft.cropName,
      quantity: draft.quantity,
      quantityKg: draft.quantityKg || 500,
      expectedPrice: draft.expectedPrice,
      location: draft.location,
      harvestDate: draft.harvestDate || 'Ready soon',
      description: draft.description || 'Harvest details captured via voice.',
      contactPreference: draft.contactPreference,
      imageUrl: APP_IMAGES.marketProduce,
      status: 'active',
      createdAt: new Date().toISOString(),
      isDemo: false,
    });
    setLastPostedId(listingId);
    setAwaitingConfirm(false);
    setTab('browse');
    onSpeak(
      te ? `మీ ${draft.cropName} జాబితా పోస్ట్ చేయబడింది.` : `Your ${draft.cropName} listing is now live with ID ${listingId}.`,
      language
    );
  };

  const handleVoiceFilter = () => {
    setFilterListening(true);
    onStartVoiceStep(async (spoken) => {
      setFilterListening(false);
      const lower = spoken.toLowerCase();
      if (lower.includes('clear') || lower.includes('all')) {
        setCropFilter('');
        setLocationFilter('');
        setMaxPriceFilter(null);
        onSpeak(te ? 'ఫిల్టర్లు తొలగించబడ్డాయి.' : 'All filters cleared.', language);
        return;
      }
      try {
        const res = await fetch('/api/market/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript: spoken, mode: 'filter' }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.agent) onLogAgents([data.agent]);
          if (data.extracted?.cropName) setCropFilter(String(data.extracted.cropName));
          if (data.extracted?.location) setLocationFilter(String(data.extracted.location));
          if (data.extracted?.maxPrice) setMaxPriceFilter(Number(data.extracted.maxPrice));
          onSpeak(te ? `ఫిల్టర్ వర్తింపజేయబడింది: ${spoken}` : `Applied voice filter for ${spoken}.`, language);
          return;
        }
      } catch {
        // Fallback keyword filter
      }
      if (lower.includes('tomato')) setCropFilter('tomato');
      if (lower.includes('chilli')) setCropFilter('chilli');
      if (lower.includes('paddy') || lower.includes('rice')) setCropFilter('paddy');
      if (lower.includes('guntur') || lower.includes('mangalagiri')) setLocationFilter('guntur');
    });
  };

  // RENDER VOICE-FIRST LOGIN GATE when signed out or switching accounts
  if (!marketAccount || showSwitcher) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#166534]">
              {te ? 'మాడ్యూల్ 03 · రైతు మార్కెట్ లాగిన్' : 'Module 03 · Rythu Market Sign In'}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a2917]">
              {te ? 'రైతు లేదా కొనుగోలుదారుగా లాగిన్ అవ్వండి' : 'Sign in as Farmer or Buyer'}
            </h1>
            <p className="mt-1 text-sm text-[#3f5a49]">
              {te
                ? 'టైపింగ్ లేకుండా ఒక ట్యాప్‌తో లాగిన్ అవ్వండి లేదా మాటలతో కొత్త ఖాతా సృష్టించండి. డెమో కోసం రైతు మరియు కొనుగోలుదారు మధ్య త్వరగా మారి చాట్ పరీక్షించండి.'
                : 'Choose a demo Farmer or Buyer profile for instant voice negotiation, or register a new profile by speaking — no typing required.'}
            </p>
          </div>
          {marketAccount && (
            <button
              type="button"
              onClick={() => setShowSwitcher(false)}
              className="px-4 py-2 rounded-xl bg-white border border-[#cfe5d2] text-xs font-semibold text-[#113b22] cursor-pointer"
            >
              {te ? 'తిరిగి వెళ్ళండి' : 'Cancel'}
            </button>
          )}
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Existing / Demo Accounts */}
          <div className="lg:col-span-7 bg-white border border-[#dceee0] rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0a2917]">
              {te ? 'అందుబాటులో ఉన్న ఖాతాలు (ఒక ట్యాప్ లాగిన్)' : 'Saved & Demo Market Accounts'}
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {marketAccounts.map((acc) => {
                const isActive = marketAccount?.accountId === acc.accountId;
                return (
                  <button
                    key={acc.accountId}
                    type="button"
                    onClick={() => {
                      onLoginAccount(acc);
                      setShowSwitcher(false);
                      onSpeak(
                        te
                          ? `${acc.name} గా లాగిన్ అయ్యారు.`
                          : `Signed in as ${acc.name} (${acc.role}).`,
                        language
                      );
                    }}
                    className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer flex flex-col gap-3 ${
                      isActive
                        ? 'bg-[#e7f6ea] border-[#15803d]'
                        : 'bg-[#f8faf8] border-[#dceee0] hover:bg-[#f4faf5] hover:border-[#166534]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold capitalize text-[#166534]">
                        {acc.role === 'farmer' ? (te ? 'రైతు' : 'Farmer') : te ? 'కొనుగోలుదారు' : 'Buyer'}
                        {acc.isDemo ? ' · DEMO' : ''}
                      </span>
                      {isActive ? (
                        <UserCheck className="w-4 h-4 text-[#15803d]" />
                      ) : (
                        <LogIn className="w-4 h-4 text-[#14532d]" />
                      )}
                    </div>
                    <div>
                      <p className="text-base font-bold text-[#0a2917]">{acc.name}</p>
                      <p className="text-xs text-[#4b6352] mt-0.5">{acc.location}</p>
                    </div>
                    <span className="mt-1 text-xs font-semibold text-[#14532d]">
                      {isActive
                        ? te ? 'ప్రస్తుతం లాగిన్‌లో ఉంది' : 'Currently signed in'
                        : te ? 'లాగిన్ అవ్వండి →' : 'Sign in & enter market →'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Voice-Only New Account Registration */}
          <div className="lg:col-span-5 bg-white border border-[#dceee0] rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0a2917]">
              {te ? 'మాటలతో కొత్త ఖాతా నమోదు' : 'Register New Profile by Voice'}
            </h2>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[#e7f6ea] rounded-xl border border-[#d1edd6]">
              <button
                type="button"
                onClick={() => setRegRole('farmer')}
                className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  regRole === 'farmer' ? 'bg-white text-[#14532d] shadow-sm' : 'text-[#365140]'
                }`}
              >
                {te ? 'నేను రైతును' : 'I am a Farmer'}
              </button>
              <button
                type="button"
                onClick={() => setRegRole('buyer')}
                className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  regRole === 'buyer' ? 'bg-white text-[#14532d] shadow-sm' : 'text-[#365140]'
                }`}
              >
                {te ? 'నేను కొనుగోలుదారును' : 'I am a Buyer'}
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-[#f8faf8] border border-[#e1efe3] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#4b6352]">{te ? 'మీ పేరు' : 'Full Name'}</p>
                  <p className={`text-sm truncate ${regName ? 'font-semibold text-[#0a2917]' : 'text-[#6a8171]'}`}>
                    {regName || (te ? 'మైక్ నొక్కి పేరు చెప్పండి' : 'Tap mic to speak name')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (regListeningField === 'name' && isListening ? onStopListening() : handleRegisterVoice('name'))}
                  className={`p-2.5 rounded-xl text-white shrink-0 cursor-pointer ${
                    regListeningField === 'name' && isListening ? 'bg-[#15803d]' : 'bg-[#14532d]'
                  }`}
                >
                  {regListeningField === 'name' && isListening ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f8faf8] border border-[#e1efe3] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#4b6352]">{te ? 'గ్రామం / నగరం' : 'Village / City'}</p>
                  <p className={`text-sm truncate ${regLocation ? 'font-semibold text-[#0a2917]' : 'text-[#6a8171]'}`}>
                    {regLocation || (te ? 'మైక్ నొక్కి ప్రాంతం చెప్పండి' : 'Tap mic to speak location')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (regListeningField === 'location' && isListening ? onStopListening() : handleRegisterVoice('location'))}
                  className={`p-2.5 rounded-xl text-white shrink-0 cursor-pointer ${
                    regListeningField === 'location' && isListening ? 'bg-[#15803d]' : 'bg-[#14532d]'
                  }`}
                >
                  {regListeningField === 'location' && isListening ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCompleteRegistration}
              className="w-full py-3 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{te ? 'ఖాతా సృష్టించి లాగిన్ అవ్వండి' : 'Create Profile & Sign In'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // SIGNED-IN MARKET WORKSPACE
  const quickReplies = marketAccount.role === 'farmer' ? QUICK_FARMER_REPLIES : QUICK_BUYER_REPLIES;

  return (
    <div className="space-y-5">
      {/* Header + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#166534]">
            {te ? 'మాడ్యూల్ 03 · వాయిస్ రైతు మార్కెట్' : 'Module 03 · Smart Farmer Marketplace'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a2917]">
            {te ? 'రైతు మార్కెట్ AI' : 'Rythu Market AI'}
          </h1>
          <p className="mt-1 text-sm text-[#3f5a49]">
            {te
              ? 'ప్రదర్శించిన ధరలు రైతులు స్వయంగా నమోదు చేసినవి — లైవ్ మండి ధరలు కావు.'
              : 'Farmer-entered expected prices with voice login and live translated buyer–farmer chat.'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#e7f6ea] rounded-xl border border-[#d1edd6] self-start sm:self-auto">
          {[
            { id: 'browse' as const, en: 'Listings', te: 'జాబితాలు' },
            { id: 'chat' as const, en: `Chat (${inquiries.length})`, te: `చాట్ (${inquiries.length})` },
            { id: 'sell' as const, en: 'Post by Voice', te: 'అమ్మకం పోస్ట్' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id ? 'bg-white text-[#113b22] shadow-sm' : 'text-[#365140] hover:text-[#113b22]'
              }`}
            >
              {te ? t.te : t.en}
            </button>
          ))}
        </div>
      </div>

      {/* Signed-in Account Bar (Quick Switch between Farmer ↔ Buyer for Live Chat Demo!) */}
      <div className="bg-white border border-[#dceee0] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#e7f6ea] text-[#14532d] flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0a2917] truncate">
              {marketAccount.name}{' '}
              <span className="font-medium text-[#166534]">
                · {marketAccount.role === 'farmer' ? (te ? 'రైతు' : 'Farmer') : te ? 'కొనుగోలుదారు' : 'Buyer'}
                {marketAccount.isDemo ? ' · DEMO' : ''}
              </span>
            </p>
            <p className="text-[11px] text-[#4b6352] truncate">{marketAccount.location}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSwitcher(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f4faf5] hover:bg-[#e7f6ea] border border-[#dceee0] text-xs font-semibold text-[#14532d] cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{te ? 'ఖాతా మార్చు' : 'Switch Account'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onLogoutAccount();
              onSpeak(te ? 'లాగ్ అవుట్ అయ్యారు.' : 'Signed out of Rythu Market.', language);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#fef2f2] border border-[#e1efe3] text-xs font-semibold text-[#4b6352] hover:text-[#991b1b] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{te ? 'లాగ్ అవుట్' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {lastPostedId && (
        <div className="bg-[#e7f6ea] border border-[#bbf7d0] rounded-xl px-4 py-3 flex items-center justify-between gap-4">
          <p className="text-xs font-semibold text-[#14532d]">
            {te ? `కొత్త జాబితా పోస్ట్ చేయబడింది: ${lastPostedId}` : `Listing published via voice · ID: ${lastPostedId}`}
          </p>
          <button type="button" onClick={() => setLastPostedId(null)} className="text-[#14532d] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BROWSE LISTINGS TAB */}
      {tab === 'browse' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#dceee0] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#3f5a49]">
              <span className="font-semibold text-[#113b22]">
                {te ? 'వాయిస్ ఫిల్టర్లు:' : 'Voice filters:'}
              </span>
              <span>{cropFilter || (te ? 'అన్ని పంటలు' : 'All crops')}</span>
              <span aria-hidden="true">·</span>
              <span>{locationFilter || (te ? 'అన్ని ప్రాంతాలు' : 'All locations')}</span>
              {maxPriceFilter !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>≤ ₹{maxPriceFilter}/kg</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={filterListening ? onStopListening : handleVoiceFilter}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer ${
                  filterListening ? 'bg-[#15803d]' : 'bg-[#14532d] hover:bg-[#166534]'
                }`}
              >
                {filterListening ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{filterListening ? 'Listening...' : te ? 'మాట్లాడి వెతకండి' : 'Search by Voice'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCropFilter('Tomato');
                  setLocationFilter('');
                  setMaxPriceFilter(null);
                }}
                className="px-3 py-2 rounded-xl text-xs font-medium bg-[#f4faf5] border border-[#dceee0] text-[#14532d] cursor-pointer"
              >
                {te ? 'టమాటా ఫిల్టర్' : 'Tomato only'}
              </button>
              {(cropFilter || locationFilter || maxPriceFilter !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    setCropFilter('');
                    setLocationFilter('');
                    setMaxPriceFilter(null);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-[#991b1b] hover:bg-[#fef2f2] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredListings.map((item) => (
              <div key={item.listingId} className="bg-white border border-[#dceee0] rounded-2xl overflow-hidden flex flex-col">
                <div className="h-40 bg-[#e7f6ea]">
                  <ResilientImage
                    src={item.imageUrl || APP_IMAGES.marketProduce}
                    alt={item.cropName}
                    className="w-full h-full object-cover"
                    fallbackTitle={item.cropName}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#4b6352]">
                    <span>
                      {item.isDemo ? 'DEMO DATA · ' : ''}
                      {item.listingId}
                    </span>
                    <span className="capitalize font-semibold text-[#166534]">{item.status}</span>
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-[#0a2917]">{item.cropName}</h3>
                  <p className="mt-1 text-sm font-semibold text-[#14532d] tabular-nums">
                    ₹{item.expectedPrice}/kg{' '}
                    <span className="text-xs font-normal text-[#4b6352]">(Farmer-entered price)</span>
                  </p>
                  <p className="mt-2 text-xs text-[#3f5a49]">
                    {item.quantity} · {item.location} · Harvest {item.harvestDate}
                  </p>
                  <p className="mt-2 text-xs text-[#4b6352] flex-1">{item.description}</p>

                  <div className="mt-4 pt-3 border-t border-[#ebf4ec] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#365140] truncate">{item.farmerName}</span>
                    <button
                      type="button"
                      onClick={() => handleOpenChatForListing(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14532d] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{te ? 'చాట్ & ఆఫర్' : 'Chat & Offer'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LIVE VOICE BUYER ↔ FARMER CHAT TAB */}
      {tab === 'chat' && (
        <div className="grid lg:grid-cols-12 gap-5 items-stretch">
          {/* Conversation List */}
          <div className="lg:col-span-4 bg-white border border-[#dceee0] rounded-2xl p-4 space-y-2 max-h-[600px] overflow-y-auto">
            <h2 className="text-xs font-bold text-[#113b22] px-2 pb-2 border-b border-[#ebf4ec]">
              {te ? 'రైతు ↔ కొనుగోలుదారు సంభాషణలు' : 'Negotiation Threads'}
            </h2>
            {inquiries.length === 0 ? (
              <p className="text-xs text-[#4b6352] p-4 text-center">
                {te ? 'ఇంకా చాట్‌లు లేవు. జాబితాల నుండి చాట్ ప్రారంభించండి.' : 'No chats yet. Open any crop listing to start chatting.'}
              </p>
            ) : (
              inquiries.map((inq) => {
                const selected = selectedInquiry?.inquiryId === inq.inquiryId;
                const lastMsg = inq.chatMessages?.[inq.chatMessages.length - 1];
                const partner =
                  marketAccount.role === 'farmer'
                    ? inq.buyerName
                    : inq.farmerName || 'Farmer';
                return (
                  <button
                    key={inq.inquiryId}
                    type="button"
                    onClick={() => setSelectedInquiryId(inq.inquiryId)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#e7f6ea] border-[#15803d]'
                        : 'bg-[#f8faf8] border-[#e1efe3] hover:bg-[#f4faf5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-[#0a2917] truncate">{inq.cropName}</span>
                      <span className="font-semibold text-[#166534] tabular-nums shrink-0">
                        ₹{inq.offerPrice}/kg
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[#365140] truncate mt-0.5">{partner}</p>
                    <p className="text-[11px] text-[#4b6352] truncate mt-1">
                      {lastMsg ? lastMsg.text : inq.message}
                    </p>
                    <p className="text-[10px] text-[#a16207] capitalize font-semibold mt-1">
                      {inq.status} · {inq.offerQuantity}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Chat Pane */}
          <div className="lg:col-span-8 bg-white border border-[#dceee0] rounded-2xl flex flex-col min-h-[520px] max-h-[600px] overflow-hidden">
            {selectedInquiry ? (
              <>
                {/* Thread Header */}
                <div className="px-5 py-3.5 border-b border-[#e1efe3] bg-[#f8faf8] flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0a2917] truncate">
                      {selectedInquiry.cropName} · {selectedInquiry.offerQuantity} · ₹{selectedInquiry.offerPrice}/kg
                    </p>
                    <p className="text-[11px] text-[#4b6352] truncate">
                      {te ? 'రైతు: ' : 'Farmer: '}
                      {selectedInquiry.farmerName || 'Ramesh Babu Koneru'}
                      {' · '}
                      {te ? 'కొనుగోలుదారు: ' : 'Buyer: '}
                      {selectedInquiry.buyerName}
                      {' · '}
                      <span className="capitalize font-semibold text-[#166534]">{selectedInquiry.status}</span>
                    </p>
                  </div>

                  {/* Quick Farmer Decision Controls */}
                  {marketAccount.role === 'farmer' && selectedInquiry.status !== 'accepted' && selectedInquiry.status !== 'rejected' && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          translateAndSendChat(
                            selectedInquiry,
                            te
                              ? `₹${selectedInquiry.offerPrice}/కిలో ధరను అంగీకరిస్తున్నాను. పికప్ సమయం ఖరారు చేద్దాం.`
                              : `I accept your offer of ₹${selectedInquiry.offerPrice}/kg for ${selectedInquiry.offerQuantity}. Please confirm pickup time.`,
                            selectedInquiry.offerPrice,
                            'accepted'
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#14532d] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{te ? 'అంగీకరించు' : 'Accept Deal'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          translateAndSendChat(
                            selectedInquiry,
                            te
                              ? 'ప్రస్తుతం ఈ ధరకు ఇవ్వలేను. ధన్యవాదాలు.'
                              : 'I cannot accept this offer price right now. Thank you.',
                            undefined,
                            'rejected'
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#fecaca] text-[#991b1b] text-xs font-semibold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{te ? 'తిరస్కరించు' : 'Decline'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Chat Messages */}
                <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-[#fbfdfb]">
                  {(selectedInquiry.chatMessages || []).map((msg) => {
                    const isMine = msg.senderRole === marketAccount.role;
                    return (
                      <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 border ${
                            isMine
                              ? 'bg-[#14532d] text-white border-[#14532d]'
                              : 'bg-white text-[#0a2917] border-[#dceee0]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-4 text-[10px] opacity-80 mb-1">
                            <span className="font-semibold">
                              {msg.senderName} ({msg.senderRole === 'farmer' ? (te ? 'రైతు' : 'Farmer') : te ? 'కొనుగోలుదారు' : 'Buyer'})
                            </span>
                            <button
                              type="button"
                              onClick={() => onSpeak(msg.text, language)}
                              className="inline-flex items-center gap-1 underline cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>{te ? 'వినండి' : 'Listen'}</span>
                            </button>
                          </div>

                          {msg.offerPrice !== undefined && (
                            <p className={`text-[11px] font-bold mb-1 tabular-nums ${isMine ? 'text-[#fef08a]' : 'text-[#166534]'}`}>
                              Offer: ₹{msg.offerPrice}/kg{msg.offerQuantity ? ` · ${msg.offerQuantity}` : ''}
                            </p>
                          )}

                          <p className="text-sm leading-relaxed">{msg.text}</p>

                          {msg.translatedText && msg.translatedText !== msg.text && (
                            <p
                              className={`mt-2 pt-2 border-t text-xs ${
                                isMine ? 'border-white/20 text-[#dcfce7]' : 'border-[#ebf4ec] text-[#365140]'
                              }`}
                            >
                              <span className="font-semibold">
                                {msg.translatedLang === 'te' ? 'తెలుగు: ' : 'English: '}
                              </span>
                              {msg.translatedText}
                            </p>
                          )}
                        </div>
                        <span className="text-[10px] text-[#6a8171] mt-1 px-1 tabular-nums">
                          {new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                {/* Voice-First Negotiation Composer (No Text Input Boxes!) */}
                <div className="p-4 border-t border-[#e1efe3] bg-white space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-[#4b6352] mr-1">
                      {te ? 'ధర మార్చు:' : 'Quick price:'}
                    </span>
                    {[selectedInquiry.offerPrice - 2, selectedInquiry.offerPrice, selectedInquiry.offerPrice + 1, selectedInquiry.offerPrice + 2]
                      .filter((p) => p > 0)
                      .map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setCounterOfferPrice(p)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer tabular-nums ${
                            counterOfferPrice === p
                              ? 'bg-[#fef08a] text-[#0a2917] border-[#eab308]'
                              : 'bg-[#f4faf5] text-[#14532d] border-[#dceee0]'
                          }`}
                        >
                          ₹{p}/kg
                        </button>
                      ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={chatSending}
                      onClick={chatListening && isListening ? onStopListening : handleSpeakChatMessage}
                      className={`flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white cursor-pointer min-h-[46px] transition-colors ${
                        chatListening && isListening ? 'bg-[#15803d]' : 'bg-[#14532d] hover:bg-[#166534]'
                      }`}
                    >
                      {chatListening && isListening ? (
                        <>
                          <Square className="w-4 h-4 fill-current" />
                          <span>{te ? 'వింటోంది... ఆపడానికి నొక్కండి' : 'Listening... Tap to stop & send'}</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4 text-[#fde047]" />
                          <span>
                            {chatSending
                              ? te ? 'అనువదించి పంపుతోంది...' : 'Translating & sending...'
                              : counterOfferPrice
                                ? te ? `₹${counterOfferPrice}/కిలో తో మాట్లాడి పంపండి` : `Speak Reply (₹${counterOfferPrice}/kg)`
                                : te ? 'మాట్లాడి సందేశం పంపండి' : 'Speak Message to Send'}
                          </span>
                        </>
                      )}
                    </button>
                    {counterOfferPrice && (
                      <button
                        type="button"
                        disabled={chatSending}
                        onClick={() =>
                          translateAndSendChat(
                            selectedInquiry,
                            te
                              ? `నా తాజా ప్రతిపాదన కిలో ₹${counterOfferPrice}. మీరు అంగీకరిస్తారా?`
                              : `My latest offer is ₹${counterOfferPrice} per kg for ${selectedInquiry.offerQuantity}. Does that work for you?`,
                            counterOfferPrice
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#fef9c3] hover:bg-[#fde047] text-[#113b22] text-xs font-semibold cursor-pointer min-h-[46px]"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{te ? `₹${counterOfferPrice} పంపు` : `Send ₹${counterOfferPrice}`}</span>
                      </button>
                    )}
                  </div>

                  {/* Quick Voice Reply Presets (Zero Typing) */}
                  <div className="flex flex-wrap gap-1.5">
                    {quickReplies.map((r) => (
                      <button
                        key={r.en}
                        type="button"
                        disabled={chatSending}
                        onClick={() => translateAndSendChat(selectedInquiry, te ? r.te : r.en, counterOfferPrice ?? undefined)}
                        className="text-left text-[11px] font-medium text-[#365140] bg-[#f4faf5] hover:bg-[#e7f6ea] border border-[#dceee0] rounded-lg px-2.5 py-1.5 cursor-pointer"
                      >
                        “{te ? r.te : r.en}”
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                <ShoppingBasket className="w-8 h-8 text-[#166534]/50 mb-2" />
                <p className="text-sm font-semibold text-[#113b22]">Select a crop negotiation thread</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* POST BY VOICE TAB */}
      {tab === 'sell' && (
        marketAccount.role !== 'farmer' ? (
          <div className="bg-white border border-[#dceee0] rounded-2xl p-10 text-center space-y-4">
            <p className="text-sm font-bold text-[#0a2917]">
              {te ? 'పంట జాబితా పోస్ట్ చేయడానికి రైతు ఖాతాకు మారండి' : 'Switch to a Farmer account to post a crop listing'}
            </p>
            <p className="text-xs text-[#4b6352]">
              You are currently signed in as a Buyer ({marketAccount.name}).
            </p>
            <button
              type="button"
              onClick={() => setShowSwitcher(true)}
              className="px-5 py-2.5 rounded-xl bg-[#14532d] text-white text-xs font-semibold cursor-pointer"
            >
              {te ? 'రైతు ఖాతాకు మారండి' : 'Switch to Farmer Account'}
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-[#dceee0] rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0a2917]">
                  {te ? 'మాటలతో పంట జాబితా రూపొందించండి' : 'Voice-Guided Crop Listing'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setDraft({
                      farmerName: marketAccount.name,
                      cropName: 'Tomato',
                      quantity: '500 kg',
                      quantityKg: 500,
                      expectedPrice: 30,
                      location: marketAccount.location,
                      harvestDate: 'Tomorrow morning',
                      description: 'Fresh firm red tomatoes ready for direct pickup.',
                      contactPreference: 'Voice chat via AgriMitra Market',
                    });
                    setAwaitingConfirm(true);
                  }}
                  className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
                >
                  {te ? 'టమాటా డెమో నింపు' : 'Load Tomato demo speech'}
                </button>
              </div>
              <div className="space-y-2.5">
                {LISTING_STEPS.map((step, idx) => {
                  const rawVal = draft[step.key];
                  const displayVal = rawVal ? (step.key === 'expectedPrice' ? `₹${rawVal}/kg` : String(rawVal)) : '';
                  const listeningHere = activeStep === idx && isListening;
                  return (
                    <div
                      key={step.key}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                        listeningHere ? 'bg-[#e7f6ea] border-[#15803d]' : 'bg-[#f8faf8] border-[#e1efe3]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#4b6352]">{te ? step.labelTe : step.labelEn}</p>
                        <p className={`text-sm mt-0.5 truncate ${displayVal ? 'font-semibold text-[#0a2917]' : 'text-[#6a8171]'}`}>
                          {displayVal || (te ? step.askTe : step.askEn)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => (listeningHere ? onStopListening() : handleVoiceListingStep(idx))}
                        className={`p-2.5 rounded-xl text-white shrink-0 cursor-pointer ${
                          listeningHere ? 'bg-[#15803d]' : 'bg-[#14532d] hover:bg-[#166534]'
                        }`}
                      >
                        {listeningHere ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#dceee0] rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0a2917]">
                {te ? 'నిర్ధారణ సారాంశం' : 'Spoken Confirmation Summary'}
              </h3>
              <div className="space-y-2 text-sm text-[#2f4938] border-y border-[#ebf4ec] py-4">
                <p><span className="font-semibold">Farmer:</span> {marketAccount.name}</p>
                <p><span className="font-semibold">Crop:</span> {draft.cropName || '—'}</p>
                <p><span className="font-semibold">Quantity:</span> {draft.quantity || '—'}</p>
                <p><span className="font-semibold">Expected price:</span> {draft.expectedPrice ? `₹${draft.expectedPrice}/kg` : '—'}</p>
                <p><span className="font-semibold">Village:</span> {draft.location || '—'}</p>
              </div>
              <button
                type="button"
                onClick={handleConfirmPost}
                className="w-full py-3 px-4 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-sm font-semibold cursor-pointer"
              >
                {awaitingConfirm ? (te ? 'నిర్ధారించి పోస్ట్ చేయండి' : 'Confirm & Publish Listing') : te ? 'జాబితాను పోస్ట్ చేయండి' : 'Publish Voice Listing'}
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}
