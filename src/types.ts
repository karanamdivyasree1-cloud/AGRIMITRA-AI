export type Language = 'en' | 'te';

export type UserRole = 'farmer' | 'buyer' | 'admin';

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'voice'
  | 'crop-doctor'
  | 'market'
  | 'schemes'
  | 'weather'
  | 'water'
  | 'admin';

export type VoiceState =
  | 'idle'
  | 'listening'
  | 'understanding'
  | 'processing'
  | 'speaking'
  | 'completed'
  | 'error';

export type AgentStatus =
  | 'waiting'
  | 'listening'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'needs-verification';

export interface AgentLog {
  taskId: string;
  agentName: string;
  responsibility: string;
  status: AgentStatus;
  resultSummary: string;
  inputPreview?: string;
  outputJson?: Record<string, unknown>;
  timestamp: string;
  durationMs?: number;
  flagged?: boolean;
}

export interface UserProfile {
  userId: string;
  name: string;
  role: UserRole;
  language: Language;
  location: string;
  state: string;
  district: string;
  village: string;
  landholdingCategory: string;
  primaryCrops: string[];
  farmingType: string;
  isDemo?: boolean;
}

export interface VoiceMessage {
  id: string;
  role: 'farmer' | 'assistant';
  language: Language;
  originalText: string;
  translatedText?: string;
  translatedLanguage?: Language;
  intent?: string;
  targetModule?: AppView;
  followUpQuestion?: string;
  agentTrace?: AgentLog[];
  timestamp: string;
  isDemo?: boolean;
}

export interface CropDoctorIntake {
  cropName: string;
  location: string;
  growthStage: string;
  symptoms: string;
  onsetTime: string;
}

export interface CropScanReport {
  scanId: string;
  userId: string;
  cropName: string;
  imageUrl: string;
  location: string;
  growthStage: string;
  symptoms: string;
  onsetTime: string;
  diagnosis: {
    plantIdentification: string;
    visibleCharacteristics: string;
    possibleDisease: string;
    diseaseCategory: string;
    visibleSymptoms: string[];
    confidenceLevel: 'Low' | 'Moderate' | 'Preliminary';
    uncertaintyExplanation: string;
    alternativePossibilities: string[];
    safeRecommendations: string[];
    expertConsultAdvice: string;
    warnings: string[];
    needsAnotherPhoto: boolean;
    photoQualityNote?: string;
    summaryEn: string;
    summaryTe: string;
  };
  createdAt: string;
  flagged?: boolean;
  isDemo?: boolean;
}

export interface MarketListing {
  listingId: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  quantity: string;
  quantityKg: number;
  expectedPrice: number; // Farmer-entered price per kg in INR
  location: string;
  harvestDate: string;
  description: string;
  contactPreference: string;
  imageUrl?: string;
  status: 'active' | 'negotiating' | 'sold' | 'closed';
  createdAt: string;
  isDemo?: boolean;
}

export interface MarketChatMessage {
  id: string;
  senderRole: 'farmer' | 'buyer';
  senderId: string;
  senderName: string;
  text: string;
  translatedText?: string;
  translatedLang?: Language;
  offerPrice?: number;
  offerQuantity?: string;
  timestamp: string;
  viaVoice?: boolean;
}

export interface MarketAccount {
  accountId: string;
  name: string;
  role: 'farmer' | 'buyer';
  location: string;
  language: Language;
  isDemo?: boolean;
}

export interface MarketInquiry {
  inquiryId: string;
  listingId: string;
  cropName: string;
  buyerId: string;
  buyerName: string;
  farmerId: string;
  farmerName?: string;
  offerPrice: number;
  offerQuantity: string;
  message: string;
  farmerReply?: string;
  chatMessages?: MarketChatMessage[];
  status: 'pending' | 'accepted' | 'rejected' | 'replied';
  createdAt: string;
  isDemo?: boolean;
}

export interface GovernmentScheme {
  schemeId: string;
  schemeName: string;
  schemeNameTe: string;
  department: string;
  stateScope: string;
  categories: string[];
  cropTypes: string[];
  eligibility: string[];
  eligibilityTe: string[];
  benefits: string;
  benefitsTe: string;
  requiredDocuments: string[];
  applicationSteps: string[];
  applicationStepsTe: string[];
  officialUrl: string;
  verifiedAt: string;
  verificationNote: string;
}

export interface WeatherForecastDay {
  date: string;
  label: string;
  condition: string;
  conditionTe: string;
  tempMax: number;
  tempMin: number;
  precipitationMm: number;
  precipitationProb: number;
  humidity: number;
  windSpeedKmh: number;
}

export interface WeatherReport {
  reportId: string;
  location: string;
  resolvedName: string;
  latitude: number;
  longitude: number;
  temperature: number;
  humidity: number;
  windSpeedKmh: number;
  rainfallMm: number;
  condition: string;
  conditionTe: string;
  forecast: WeatherForecastDay[];
  alerts: string[];
  agriculturalAdviceEn: string;
  agriculturalAdviceTe: string;
  source: 'open-meteo-live' | 'demo-data';
  fetchedAt: string;
  isDemo?: boolean;
}

export interface WaterIntake {
  cropName: string;
  soilType: string;
  farmArea: string;
  growthStage: string;
  waterAvailability: string;
  irrigationMethod: string;
  recentRainfall: string;
  location: string;
  observedSoilMoisture: string;
}

export interface WaterReport {
  reportId: string;
  userId: string;
  intake: WaterIntake;
  rainfallContext: string;
  guidance: {
    waterManagementSummary: string;
    rainfallConsiderations: string;
    irrigationTiming: string[];
    waterConservationMethods: string[];
    dripGuidance: string;
    soilMoistureMonitoring: string[];
    assumptionsAndUncertainty: string;
    summaryEn: string;
    summaryTe: string;
  };
  createdAt: string;
  isDemo?: boolean;
}

export interface AppNotification {
  id: string;
  titleEn: string;
  titleTe: string;
  detailEn: string;
  detailTe: string;
  module: AppView;
  timestamp: string;
  isDemo?: boolean;
}

export interface OrchestratorResponse {
  language: Language;
  originalTranscript: string;
  translatedText: string;
  translatedLanguage: Language;
  intent: string;
  targetModule?: AppView;
  switchLanguage?: Language;
  commandAction?:
    | 'none'
    | 'navigate'
    | 'switch-language'
    | 'stop-speaking'
    | 'pause-listening'
    | 'resume-listening'
    | 'repeat-response'
    | 'clear-conversation'
    | 'start-demo'
    | 'use-geolocation'
    | 'read-notifications'
    | 'show-crops'
    | 'show-last-report';
  extractedEntities: Record<string, string | number | undefined>;
  followUpQuestion?: string;
  replyEn: string;
  replyTe: string;
  spokenText: string;
  needsConfirmation?: boolean;
  agentsExecuted: AgentLog[];
  poweredBy: 'gemini-live' | 'fallback-unavailable';
  errorMessage?: string;
}
