import { useCallback, useEffect, useState } from 'react';
import {
  DEMO_ADMIN_PROFILE,
  DEMO_BUYER_PROFILE,
  DEMO_CROP_SCANS,
  DEMO_FARMER_PROFILE,
  DEMO_MARKET_INQUIRIES,
  DEMO_MARKET_LISTINGS,
  DEMO_NOTIFICATIONS,
  DEMO_WATER_REPORTS,
  INITIAL_AGENT_REGISTRY,
} from '../data/demoData';
import type {
  AgentLog,
  AppNotification,
  CropScanReport,
  Language,
  MarketAccount,
  MarketChatMessage,
  MarketInquiry,
  MarketListing,
  UserProfile,
  UserRole,
  VoiceMessage,
  WaterReport,
  WeatherReport,
} from '../types';

const STORAGE_KEY = 'agrimitra_ai_state_v1';

const DEFAULT_MARKET_ACCOUNTS: MarketAccount[] = [
  {
    accountId: DEMO_FARMER_PROFILE.userId,
    name: DEMO_FARMER_PROFILE.name,
    role: 'farmer',
    location: DEMO_FARMER_PROFILE.location,
    language: 'en',
    isDemo: true,
  },
  {
    accountId: DEMO_BUYER_PROFILE.userId,
    name: DEMO_BUYER_PROFILE.name,
    role: 'buyer',
    location: DEMO_BUYER_PROFILE.location,
    language: 'en',
    isDemo: true,
  },
];

interface PersistedState {
  language: Language;
  role: UserRole;
  demoMode: boolean;
  marketAccount: MarketAccount | null;
  marketAccounts: MarketAccount[];
  messages: VoiceMessage[];
  cropScans: CropScanReport[];
  listings: MarketListing[];
  inquiries: MarketInquiry[];
  waterReports: WaterReport[];
  weatherHistory: WeatherReport[];
  agentLogs: AgentLog[];
  notifications: AppNotification[];
}

function getDefaultState(): PersistedState {
  return {
    language: 'en',
    role: 'farmer',
    demoMode: true,
    marketAccount: DEFAULT_MARKET_ACCOUNTS[0],
    marketAccounts: DEFAULT_MARKET_ACCOUNTS,
    messages: [],
    cropScans: DEMO_CROP_SCANS,
    listings: DEMO_MARKET_LISTINGS,
    inquiries: DEMO_MARKET_INQUIRIES,
    waterReports: DEMO_WATER_REPORTS,
    weatherHistory: [],
    agentLogs: INITIAL_AGENT_REGISTRY,
    notifications: DEMO_NOTIFICATIONS,
  };
}

function loadState(): PersistedState {
  if (typeof window === 'undefined') return getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const savedScans = Array.isArray(parsed.cropScans) ? parsed.cropScans : [];
    const existingIds = new Set(savedScans.map((s) => s.scanId));
    const missingDemos = DEMO_CROP_SCANS.filter((d) => !existingIds.has(d.scanId));
    const mergedScans = [...savedScans, ...missingDemos];

    const savedInquiries = Array.isArray(parsed.inquiries) ? parsed.inquiries : [];
    const savedInqIds = new Set(savedInquiries.map((i) => i.inquiryId));
    const missingInqDemos = DEMO_MARKET_INQUIRIES.filter((d) => !savedInqIds.has(d.inquiryId));
    const mergedInquiries = [...savedInquiries.map((inq) => {
      if (Array.isArray(inq.chatMessages) && inq.chatMessages.length > 0) return inq;
      const demoMatch = DEMO_MARKET_INQUIRIES.find((d) => d.inquiryId === inq.inquiryId);
      return {
        ...inq,
        farmerName: inq.farmerName || demoMatch?.farmerName || DEMO_FARMER_PROFILE.name,
        chatMessages: demoMatch?.chatMessages || [
          {
            id: `chat-init-${inq.inquiryId}`,
            senderRole: 'buyer' as const,
            senderId: inq.buyerId,
            senderName: inq.buyerName,
            text: inq.message,
            offerPrice: inq.offerPrice,
            offerQuantity: inq.offerQuantity,
            timestamp: inq.createdAt,
            viaVoice: true,
          },
        ],
      };
    }), ...missingInqDemos];

    const accounts = Array.isArray(parsed.marketAccounts) && parsed.marketAccounts.length > 0
      ? parsed.marketAccounts
      : DEFAULT_MARKET_ACCOUNTS;

    return {
      ...getDefaultState(),
      ...parsed,
      marketAccounts: accounts,
      marketAccount: parsed.marketAccount === undefined ? accounts[0] : parsed.marketAccount,
      inquiries: mergedInquiries,
      cropScans: mergedScans,
      agentLogs: Array.isArray(parsed.agentLogs) && parsed.agentLogs.length > 0 ? parsed.agentLogs : INITIAL_AGENT_REGISTRY,
    };
  } catch {
    return getDefaultState();
  }
}

export function useAgriStore() {
  const [state, setState] = useState<PersistedState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded on large base64 previews
    }
  }, [state]);

  const userProfile: UserProfile =
    state.role === 'buyer'
      ? { ...DEMO_BUYER_PROFILE, language: state.language }
      : state.role === 'admin'
        ? { ...DEMO_ADMIN_PROFILE, language: state.language }
        : { ...DEMO_FARMER_PROFILE, language: state.language };

  const setLanguage = useCallback((language: Language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const setRole = useCallback((role: UserRole) => {
    setState((prev) => ({ ...prev, role }));
  }, []);

  const setDemoMode = useCallback((demoMode: boolean) => {
    setState((prev) => ({ ...prev, demoMode }));
  }, []);

  const addMessage = useCallback((msg: VoiceMessage) => {
    setState((prev) => ({ ...prev, messages: [...prev.messages.slice(-40), msg] }));
  }, []);

  const clearMessages = useCallback(() => {
    setState((prev) => ({ ...prev, messages: [] }));
  }, []);

  const appendAgentLogs = useCallback((logs: AgentLog[]) => {
    if (!logs || logs.length === 0) return;
    setState((prev) => {
      const updated = [...logs, ...prev.agentLogs];
      return { ...prev, agentLogs: updated.slice(0, 60) };
    });
  }, []);

  const toggleFlagAgentLog = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      agentLogs: prev.agentLogs.map((l) => (l.taskId === taskId ? { ...l, flagged: !l.flagged } : l)),
    }));
  }, []);

  const addCropScan = useCallback((scan: CropScanReport) => {
    setState((prev) => ({
      ...prev,
      cropScans: [scan, ...prev.cropScans].slice(0, 12),
      notifications: [
        {
          id: `n-${Date.now()}`,
          titleEn: `Crop Report Saved: ${scan.cropName}`,
          titleTe: `పంట నివేదిక సేవ్ చేయబడింది: ${scan.cropName}`,
          detailEn: scan.diagnosis.possibleDisease,
          detailTe: scan.diagnosis.summaryTe.slice(0, 90),
          module: 'crop-doctor' as const,
          timestamp: scan.createdAt,
        },
        ...prev.notifications,
      ].slice(0, 15),
    }));
  }, []);

  const toggleFlagScan = useCallback((scanId: string) => {
    setState((prev) => ({
      ...prev,
      cropScans: prev.cropScans.map((s) => (s.scanId === scanId ? { ...s, flagged: !s.flagged } : s)),
    }));
  }, []);

  const addListing = useCallback((listing: MarketListing) => {
    setState((prev) => ({
      ...prev,
      listings: [listing, ...prev.listings],
      notifications: [
        {
          id: `n-${Date.now()}`,
          titleEn: `Listing Posted: ${listing.cropName} (${listing.quantity})`,
          titleTe: `జాబితా పోస్ట్ చేయబడింది: ${listing.cropName} (${listing.quantity})`,
          detailEn: `Farmer-entered price ₹${listing.expectedPrice}/kg · ${listing.location}`,
          detailTe: `రైతు ఆశించిన ధర ₹${listing.expectedPrice}/కిలో · ${listing.location}`,
          module: 'market' as const,
          timestamp: listing.createdAt,
        },
        ...prev.notifications,
      ].slice(0, 15),
    }));
  }, []);

  const addInquiry = useCallback((inquiry: MarketInquiry) => {
    setState((prev) => ({
      ...prev,
      inquiries: [inquiry, ...prev.inquiries],
      listings: prev.listings.map((l) =>
        l.listingId === inquiry.listingId && l.status === 'active' ? { ...l, status: 'negotiating' } : l
      ),
      notifications: [
        {
          id: `n-${Date.now()}`,
          titleEn: `New Offer on ${inquiry.cropName}`,
          titleTe: `${inquiry.cropName} పై కొత్త ఆఫర్`,
          detailEn: `${inquiry.buyerName} offered ₹${inquiry.offerPrice}/kg for ${inquiry.offerQuantity}`,
          detailTe: `${inquiry.buyerName} కిలో ₹${inquiry.offerPrice} ఆఫర్ చేశారు (${inquiry.offerQuantity})`,
          module: 'market' as const,
          timestamp: inquiry.createdAt,
        },
        ...prev.notifications,
      ].slice(0, 15),
    }));
  }, []);

  const updateInquiryStatus = useCallback(
    (inquiryId: string, status: MarketInquiry['status'], farmerReply?: string) => {
      setState((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) =>
          inq.inquiryId === inquiryId
            ? { ...inq, status, farmerReply: farmerReply ?? inq.farmerReply }
            : inq
        ),
        listings:
          status === 'accepted'
            ? prev.listings.map((l) => {
                const match = prev.inquiries.find((inq) => inq.inquiryId === inquiryId);
                return match && l.listingId === match.listingId ? { ...l, status: 'sold' } : l;
              })
            : prev.listings,
      }));
    },
    []
  );

  const addInquiryChatMessage = useCallback(
    (inquiryId: string, chatMessage: MarketChatMessage, statusUpdate?: MarketInquiry['status']) => {
      setState((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) => {
          if (inq.inquiryId !== inquiryId) return inq;
          const nextChats = [...(inq.chatMessages || []), chatMessage];
          return {
            ...inq,
            offerPrice: chatMessage.offerPrice ?? inq.offerPrice,
            offerQuantity: chatMessage.offerQuantity ?? inq.offerQuantity,
            farmerReply: chatMessage.senderRole === 'farmer' ? chatMessage.text : inq.farmerReply,
            status: statusUpdate ?? (inq.status === 'pending' ? 'replied' : inq.status),
            chatMessages: nextChats,
          };
        }),
        listings:
          statusUpdate === 'accepted'
            ? prev.listings.map((l) => {
                const match = prev.inquiries.find((inq) => inq.inquiryId === inquiryId);
                return match && l.listingId === match.listingId ? { ...l, status: 'sold' } : l;
              })
            : prev.listings,
        notifications: [
          {
            id: `n-${Date.now()}`,
            titleEn: `New Market Message from ${chatMessage.senderName}`,
            titleTe: `${chatMessage.senderName} నుండి కొత్త మార్కెట్ సందేశం`,
            detailEn: chatMessage.text.slice(0, 80),
            detailTe: (chatMessage.translatedLang === 'te' && chatMessage.translatedText ? chatMessage.translatedText : chatMessage.text).slice(0, 80),
            module: 'market' as const,
            timestamp: chatMessage.timestamp,
          },
          ...prev.notifications,
        ].slice(0, 15),
      }));
    },
    []
  );

  const loginMarketAccount = useCallback((account: MarketAccount) => {
    setState((prev) => ({
      ...prev,
      marketAccount: account,
      role: account.role,
    }));
  }, []);

  const logoutMarketAccount = useCallback(() => {
    setState((prev) => ({
      ...prev,
      marketAccount: null,
    }));
  }, []);

  const registerMarketAccount = useCallback((account: MarketAccount) => {
    setState((prev) => ({
      ...prev,
      marketAccounts: [...prev.marketAccounts, account],
      marketAccount: account,
      role: account.role,
    }));
  }, []);

  const addWaterReport = useCallback((report: WaterReport) => {
    setState((prev) => ({
      ...prev,
      waterReports: [report, ...prev.waterReports].slice(0, 10),
    }));
  }, []);

  const addWeatherReport = useCallback((report: WeatherReport) => {
    setState((prev) => ({
      ...prev,
      weatherHistory: [report, ...prev.weatherHistory].slice(0, 8),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = getDefaultState();
    setState(fresh);
  }, []);

  return {
    ...state,
    userProfile,
    setLanguage,
    setRole,
    setDemoMode,
    addMessage,
    clearMessages,
    appendAgentLogs,
    toggleFlagAgentLog,
    addCropScan,
    toggleFlagScan,
    addListing,
    addInquiry,
    updateInquiryStatus,
    addInquiryChatMessage,
    loginMarketAccount,
    logoutMarketAccount,
    registerMarketAccount,
    addWaterReport,
    addWeatherReport,
    resetDemoData,
  };
}
