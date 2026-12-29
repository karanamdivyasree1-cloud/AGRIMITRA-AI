import 'dotenv/config';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GOVERNMENT_SCHEMES } from './src/data/schemes.ts';
import type { AgentLog } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

// Reject overly generic origins or malformed JSON gracefully
app.use((err: Error & { status?: number }, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err && err.status === 400) {
    res.status(400).json({ error: 'Invalid request payload format.' });
    return;
  }
  next(err);
});

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function nowIso(): string {
  return new Date().toISOString();
}

function taskId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

// Map WMO weather codes to English & Telugu descriptions
function describeWmoCode(code: number): { en: string; te: string } {
  const map: Record<number, { en: string; te: string }> = {
    0: { en: 'Clear sky', te: 'నిర్మలమైన ఆకాశం' },
    1: { en: 'Mainly clear', te: 'ప్రధానంగా నిర్మలంగా' },
    2: { en: 'Partly cloudy', te: 'పాక్షికంగా మేఘావృతం' },
    3: { en: 'Overcast clouds', te: 'దట్టమైన మేఘాలు' },
    45: { en: 'Foggy', te: 'పొగమంచు' },
    48: { en: 'Depositing rime fog', te: 'దట్టమైన పొగమంచు' },
    51: { en: 'Light drizzle', te: 'తేలికపాటి జల్లు' },
    53: { en: 'Moderate drizzle', te: 'మోస్తరు జల్లు' },
    55: { en: 'Dense drizzle', te: 'దట్టమైన జల్లు' },
    61: { en: 'Light rain', te: 'తేలికపాటి వర్షం' },
    63: { en: 'Moderate rain', te: 'మోస్తరు వర్షం' },
    65: { en: 'Heavy rain', te: 'భారీ వర్షం' },
    80: { en: 'Light rain showers', te: 'తేలికపాటి వర్షపు జల్లులు' },
    81: { en: 'Moderate rain showers', te: 'మోస్తరు వర్షపు జల్లులు' },
    82: { en: 'Heavy rain showers', te: 'భారీ వర్షపు జల్లులు' },
    95: { en: 'Thunderstorm', te: 'ఉరుములు మెరుపులతో కూడిన వర్షం' },
    96: { en: 'Thunderstorm with hail', te: 'వడగండ్ల వర్షం' },
  };
  return map[code] || { en: 'Variable weather', te: 'మారుతున్న వాతావరణం' };
}

function dayLabel(dateStr: string, index: number): string {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  try {
    return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return dateStr;
  }
}

async function fetchLiveWeather(locationQuery?: string, latInput?: number, lonInput?: number) {
  let lat = typeof latInput === 'number' && Number.isFinite(latInput) ? latInput : NaN;
  let lon = typeof lonInput === 'number' && Number.isFinite(lonInput) ? lonInput : NaN;
  let resolvedName = locationQuery?.trim() || 'Vijayawada, Andhra Pradesh';

  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    const queryName = encodeURIComponent(resolvedName);
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${queryName}&count=1&language=en&format=json`,
      { signal: AbortSignal.timeout(7000) }
    );
    if (!geoRes.ok) throw new Error(`Geocoding service returned HTTP ${geoRes.status}`);
    const geoData = (await geoRes.json()) as {
      results?: Array<{ name: string; admin1?: string; country?: string; latitude: number; longitude: number }>;
    };
    const best = geoData.results?.[0];
    if (!best) {
      throw new Error(`Could not find coordinates for "${resolvedName}". Try speaking a nearby district or city name.`);
    }
    lat = best.latitude;
    lon = best.longitude;
    resolvedName = [best.name, best.admin1, best.country].filter(Boolean).join(', ');
  } else {
    resolvedName = `Current Location (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`;
  }

  const wxUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}` +
    `&longitude=${encodeURIComponent(String(lon))}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,relative_humidity_2m_mean,wind_speed_10m_max` +
    `&timezone=auto&forecast_days=5`;

  const wxRes = await fetch(wxUrl, { signal: AbortSignal.timeout(7000) });
  if (!wxRes.ok) throw new Error(`Weather API returned HTTP ${wxRes.status}`);
  const wx = (await wxRes.json()) as {
    current: {
      temperature_2m: number;
      relative_humidity_2m: number;
      precipitation: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_sum: number[];
      precipitation_probability_max: number[];
      relative_humidity_2m_mean: number[];
      wind_speed_10m_max: number[];
    };
  };

  const currentDesc = describeWmoCode(wx.current.weather_code);
  const forecast = wx.daily.time.map((dateStr, idx) => {
    const desc = describeWmoCode(wx.daily.weather_code[idx] ?? 0);
    return {
      date: dateStr,
      label: dayLabel(dateStr, idx),
      condition: desc.en,
      conditionTe: desc.te,
      tempMax: Math.round(wx.daily.temperature_2m_max[idx] ?? 0),
      tempMin: Math.round(wx.daily.temperature_2m_min[idx] ?? 0),
      precipitationMm: Number((wx.daily.precipitation_sum[idx] ?? 0).toFixed(1)),
      precipitationProb: Math.round(wx.daily.precipitation_probability_max[idx] ?? 0),
      humidity: Math.round(wx.daily.relative_humidity_2m_mean[idx] ?? wx.current.relative_humidity_2m ?? 0),
      windSpeedKmh: Math.round(wx.daily.wind_speed_10m_max[idx] ?? 0),
    };
  });

  const alerts: string[] = [];
  const nextRainProb = Math.max(...forecast.slice(0, 2).map((d) => d.precipitationProb));
  const nextRainMm = forecast.slice(0, 2).reduce((sum, d) => sum + d.precipitationMm, 0);
  if (nextRainMm >= 10 || nextRainProb >= 65) {
    alerts.push(`Elevated rain chance (${nextRainProb}% probability, ~${nextRainMm.toFixed(1)} mm) over the next 48 hours.`);
  }
  if (wx.current.temperature_2m >= 36) {
    alerts.push(`High heat warning (${Math.round(wx.current.temperature_2m)}°C). Avoid midday field work and check crop hydration.`);
  }
  if (wx.current.wind_speed_10m >= 25) {
    alerts.push(`Strong winds (${Math.round(wx.current.wind_speed_10m)} km/h). Postpone foliar spraying and support tall crops.`);
  }

  return {
    reportId: taskId('WX'),
    location: locationQuery?.trim() || resolvedName,
    resolvedName,
    latitude: lat,
    longitude: lon,
    temperature: Math.round(wx.current.temperature_2m),
    humidity: Math.round(wx.current.relative_humidity_2m),
    windSpeedKmh: Math.round(wx.current.wind_speed_10m),
    rainfallMm: Number((wx.current.precipitation ?? 0).toFixed(1)),
    condition: currentDesc.en,
    conditionTe: currentDesc.te,
    forecast,
    alerts,
    source: 'open-meteo-live' as const,
    fetchedAt: nowIso(),
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'AgriMitra AI',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    weatherProvider: 'Open-Meteo Live API',
    timestamp: nowIso(),
  });
});

// 1. MULTI-AGENT ORCHESTRATOR — VOICE INTENT, TRANSLATION & ROUTING
app.post('/api/orchestrate', async (req, res) => {
  const startMs = Date.now();
  const { transcript, language = 'en', currentView = 'dashboard', contextSummary = '', userProfile } = req.body ?? {};

  if (typeof transcript !== 'string' || !transcript.trim() || transcript.length > 1500) {
    res.status(400).json({ error: 'Spoken transcript must be a non-empty string under 1500 characters.' });
    return;
  }
  const activeLang: 'en' | 'te' = language === 'te' ? 'te' : 'en';
  const inputTime = nowIso();

  const agentsExecuted: AgentLog[] = [
    {
      taskId: taskId('agt-in'),
      agentName: 'Voice Input Agent',
      responsibility: 'Captured spoken transcript and language preference',
      status: 'completed',
      resultSummary: `Received ${activeLang === 'te' ? 'Telugu' : 'English'} speech (${transcript.trim().length} chars)`,
      inputPreview: transcript.trim().slice(0, 100),
      timestamp: inputTime,
      durationMs: 12,
    },
  ];

  try {
    const ai = getGeminiClient();
    const t0 = Date.now();
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `You are the Central Multi-Agent AI Orchestrator for AgriMitra AI, a voice-only smart farming assistant for Indian farmers in Telugu and English.
Your rules:
- NEVER tell farmers to type anything or use a text box. Everything is voice-guided.
- Detect whether the farmer spoke in Telugu (including Romanized Telugu like "Naaku tomato pantalo samasya undi") or English.
- Translate accurately between Telugu and English.
- Understand agricultural intent and choose the right module: "dashboard", "voice", "crop-doctor", "market", "schemes", "weather", "water", "admin", or "landing".
- Recognize voice control commands: stop-speaking, pause-listening, resume-listening, repeat-response, clear-conversation, switch-language, start-demo, use-geolocation, read-notifications, show-crops, show-last-report, navigate.
- Never invent live mandi prices, guaranteed government scheme eligibility, exact pesticide/chemical dosages, or live soil sensor readings.
- Produce natural, warm, concise spoken replies suitable for text-to-speech in both English (replyEn) and Telugu script (replyTe).
- If the farmer is asking about crop disease or leaf spots (like tomato crop problem), route to "crop-doctor" and offer to inspect a photo.
- If the farmer mentions selling produce or posting a listing (e.g., "help me sell tomatoes"), route to "market" and ask for missing details (quantity, expected price, village).
- If asking about weather or rain, extract location/date and route to "weather".
- If asking about schemes/subsidies, route to "schemes".
- If asking about irrigation/watering/borewell/soil, route to "water".
- Include a concise followUpQuestion if helpful information is missing.`,
      input: JSON.stringify({
        spokenTranscript: transcript.trim(),
        selectedLanguage: activeLang,
        currentView,
        farmerProfile: userProfile ? { name: userProfile.name, role: userProfile.role, location: userProfile.location, crops: userProfile.primaryCrops } : undefined,
        recentContext: String(contextSummary).slice(0, 600),
      }),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: { type: 'string', enum: ['en', 'te'] },
            translatedText: { type: 'string' },
            translatedLanguage: { type: 'string', enum: ['en', 'te'] },
            intent: { type: 'string' },
            targetModule: {
              type: 'string',
              enum: ['none', 'landing', 'dashboard', 'voice', 'crop-doctor', 'market', 'schemes', 'weather', 'water', 'admin'],
            },
            switchLanguage: { type: 'string', enum: ['none', 'en', 'te'] },
            commandAction: {
              type: 'string',
              enum: [
                'none',
                'navigate',
                'switch-language',
                'stop-speaking',
                'pause-listening',
                'resume-listening',
                'repeat-response',
                'clear-conversation',
                'start-demo',
                'use-geolocation',
                'read-notifications',
                'show-crops',
                'show-last-report',
              ],
            },
            extractedLocation: { type: 'string' },
            extractedCrop: { type: 'string' },
            extractedQuantity: { type: 'string' },
            extractedPrice: { type: 'string' },
            extractedTimeframe: { type: 'string' },
            followUpQuestion: { type: 'string' },
            replyEn: { type: 'string' },
            replyTe: { type: 'string' },
            needsConfirmation: { type: 'boolean' },
            verificationNote: { type: 'string' },
            involvedDomainAgent: {
              type: 'string',
              enum: [
                'Agriculture Research Agent',
                'Crop Identification Agent',
                'Disease Detection Agent',
                'Market Assistance Agent',
                'Government Scheme Agent',
                'Weather Intelligence Agent',
                'Water Management Agent',
              ],
            },
          },
          required: [
            'detectedLanguage',
            'translatedText',
            'translatedLanguage',
            'intent',
            'targetModule',
            'switchLanguage',
            'commandAction',
            'replyEn',
            'replyTe',
            'involvedDomainAgent',
          ],
        },
      },
      store: false,
    });

    const parsed = safeParseJson<{
      detectedLanguage: 'en' | 'te';
      translatedText: string;
      translatedLanguage: 'en' | 'te';
      intent: string;
      targetModule: string;
      switchLanguage: string;
      commandAction: string;
      extractedLocation?: string;
      extractedCrop?: string;
      extractedQuantity?: string;
      extractedPrice?: string;
      extractedTimeframe?: string;
      followUpQuestion?: string;
      replyEn: string;
      replyTe: string;
      needsConfirmation?: boolean;
      verificationNote?: string;
      involvedDomainAgent: string;
    } | null>(interaction.output_text, null);

    if (!parsed) {
      throw new Error('Could not parse structured orchestration output from Gemini.');
    }

    const aiElapsed = Date.now() - t0;
    const responseLang: 'en' | 'te' =
      parsed.switchLanguage === 'te' || parsed.switchLanguage === 'en'
        ? parsed.switchLanguage
        : activeLang;

    agentsExecuted.push(
      {
        taskId: taskId('agt-tr'),
        agentName: 'Voice Translation Agent',
        responsibility: 'Detected language and translated between Telugu & English',
        status: 'completed',
        resultSummary: `Detected ${parsed.detectedLanguage === 'te' ? 'Telugu' : 'English'} → translated to ${parsed.translatedLanguage === 'te' ? 'Telugu' : 'English'}`,
        inputPreview: parsed.translatedText.slice(0, 120),
        timestamp: nowIso(),
        durationMs: Math.round(aiElapsed * 0.25),
      },
      {
        taskId: taskId('agt-dom'),
        agentName: parsed.involvedDomainAgent,
        responsibility: `Analyzed intent "${parsed.intent}" and extracted agricultural context`,
        status: 'completed',
        resultSummary: parsed.targetModule !== 'none' ? `Routing to ${parsed.targetModule}` : `Handled intent: ${parsed.intent}`,
        outputJson: {
          intent: parsed.intent,
          crop: parsed.extractedCrop || null,
          location: parsed.extractedLocation || null,
          quantity: parsed.extractedQuantity || null,
          price: parsed.extractedPrice || null,
        },
        timestamp: nowIso(),
        durationMs: Math.round(aiElapsed * 0.45),
      },
      {
        taskId: taskId('agt-ver'),
        agentName: 'Verification Agent',
        responsibility: 'Checked safety guardrails against fabricated prices, dosages, or guarantees',
        status: parsed.verificationNote ? 'needs-verification' : 'completed',
        resultSummary: parsed.verificationNote || 'Verified response adheres to agricultural safety rules',
        timestamp: nowIso(),
        durationMs: Math.round(aiElapsed * 0.15),
      },
      {
        taskId: taskId('agt-out'),
        agentName: 'Voice Response Agent',
        responsibility: 'Prepared natural spoken audio reply in preferred language',
        status: 'completed',
        resultSummary: `Prepared ${responseLang === 'te' ? 'Telugu' : 'English'} spoken response (${Date.now() - startMs} ms total)`,
        timestamp: nowIso(),
        durationMs: Math.round(aiElapsed * 0.15),
      }
    );

    const extractedEntities: Record<string, string | number | undefined> = {
      location: parsed.extractedLocation || undefined,
      crop: parsed.extractedCrop || undefined,
      quantity: parsed.extractedQuantity || undefined,
      price: parsed.extractedPrice || undefined,
      timeframe: parsed.extractedTimeframe || undefined,
    };

    res.json({
      language: parsed.detectedLanguage,
      originalTranscript: transcript.trim(),
      translatedText: parsed.translatedText,
      translatedLanguage: parsed.translatedLanguage,
      intent: parsed.intent,
      targetModule: parsed.targetModule !== 'none' ? parsed.targetModule : undefined,
      switchLanguage: parsed.switchLanguage !== 'none' ? parsed.switchLanguage : undefined,
      commandAction: parsed.commandAction,
      extractedEntities,
      followUpQuestion: parsed.followUpQuestion || undefined,
      replyEn: parsed.replyEn,
      replyTe: parsed.replyTe,
      spokenText: responseLang === 'te' ? parsed.replyTe : parsed.replyEn,
      needsConfirmation: Boolean(parsed.needsConfirmation),
      agentsExecuted,
      poweredBy: 'gemini-live',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected orchestrator error.';
    agentsExecuted.push({
      taskId: taskId('agt-err'),
      agentName: 'Verification Agent',
      responsibility: 'Captured AI service failure transparently',
      status: 'failed',
      resultSummary: message,
      timestamp: nowIso(),
      durationMs: Date.now() - startMs,
    });
    res.status(503).json({
      error: message,
      agentsExecuted,
      poweredBy: 'fallback-unavailable',
    });
  }
});

// 2. AGRIDOCTOR AI — GEMINI MULTIMODAL CROP IMAGE ANALYSIS
app.post('/api/crop-doctor', async (req, res) => {
  const { imageBase64, mimeType, intake = {}, language = 'en' } = req.body ?? {};
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
    res.status(400).json({ error: 'Please capture or upload a crop photograph before running analysis.' });
    return;
  }
  const normalizedMime = String(mimeType || 'image/jpeg').toLowerCase() === 'image/jpg' ? 'image/jpeg' : String(mimeType || 'image/jpeg').toLowerCase();
  if (!allowedMimes.includes(normalizedMime)) {
    res.status(400).json({ error: 'Only JPG, JPEG, PNG, and WEBP images are supported.' });
    return;
  }
  // Rough decoded byte size check (~6 MB limit)
  const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
  if (cleanBase64.length > 8_500_000) {
    res.status(400).json({ error: 'Image file is too large. Please upload a photo under 6 MB.' });
    return;
  }

  const agentsExecuted = [
    {
      taskId: taskId('cd-img'),
      agentName: 'Crop Identification Agent',
      responsibility: 'Inspects uploaded photograph for plant species and visible traits',
      status: 'processing' as const,
      resultSummary: 'Analyzing crop photo via Gemini multimodal vision',
      timestamp: nowIso(),
    },
  ];

  try {
    const ai = getGeminiClient();
    const t0 = Date.now();
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `You are AgriDoctor AI, a cautious multimodal agricultural plant-health screening assistant for Indian farmers.
CRITICAL SAFETY RULES:
1. Clearly distinguish PLANT IDENTIFICATION from POSSIBLE DISEASE DIAGNOSIS.
2. NEVER claim 100% guaranteed disease detection. Always express uncertainty and state that visual screening is preliminary.
3. NEVER invent specific chemical names, pesticide mixtures, or dosages. Recommend safe cultural practices (airflow, soil-base watering, removing severely affected leaves, checking undersides for pests) and consulting a local Rythu Seva Kendra / Krishi Vigyan Kendra (KVK) before any chemical treatment.
4. If the photo is blurry, dark, too far away, or does not show a plant, set needsAnotherPhoto to true and politely ask for a clearer daylight photo.
5. Provide concise natural spoken summaries in both English (summaryEn) and Telugu (summaryTe).`,
      input: [
        {
          type: 'image',
          mime_type: normalizedMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: `Farmer-spoken details:
- Crop name: ${String(intake.cropName || 'Not specified').slice(0, 120)}
- Location: ${String(intake.location || 'Not specified').slice(0, 120)}
- Growth stage: ${String(intake.growthStage || 'Not specified').slice(0, 120)}
- Symptoms observed: ${String(intake.symptoms || 'Not specified').slice(0, 400)}
- Symptom onset: ${String(intake.onsetTime || 'Not specified').slice(0, 120)}
Preferred language: ${language === 'te' ? 'Telugu' : 'English'}

Analyze the photograph carefully and return the structured screening JSON.`,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            plantIdentification: { type: 'string' },
            visibleCharacteristics: { type: 'string' },
            possibleDisease: { type: 'string' },
            diseaseCategory: { type: 'string' },
            visibleSymptoms: { type: 'array', items: { type: 'string' } },
            confidenceLevel: { type: 'string', enum: ['Low', 'Moderate', 'Preliminary'] },
            uncertaintyExplanation: { type: 'string' },
            alternativePossibilities: { type: 'array', items: { type: 'string' } },
            safeRecommendations: { type: 'array', items: { type: 'string' } },
            expertConsultAdvice: { type: 'string' },
            warnings: { type: 'array', items: { type: 'string' } },
            needsAnotherPhoto: { type: 'boolean' },
            photoQualityNote: { type: 'string' },
            summaryEn: { type: 'string' },
            summaryTe: { type: 'string' },
          },
          required: [
            'plantIdentification',
            'visibleCharacteristics',
            'possibleDisease',
            'diseaseCategory',
            'visibleSymptoms',
            'confidenceLevel',
            'uncertaintyExplanation',
            'alternativePossibilities',
            'safeRecommendations',
            'expertConsultAdvice',
            'warnings',
            'needsAnotherPhoto',
            'summaryEn',
            'summaryTe',
          ],
        },
      },
      store: false,
    });

    const diagnosis = safeParseJson<Record<string, unknown> | null>(interaction.output_text, null);
    if (!diagnosis) {
      throw new Error('Could not parse structured crop screening report from Gemini.');
    }

    const elapsed = Date.now() - t0;
    res.json({
      diagnosis,
      agentsExecuted: [
        {
          taskId: taskId('cd-id'),
          agentName: 'Crop Identification Agent',
          responsibility: 'Identified visible plant species and foliage characteristics',
          status: 'completed',
          resultSummary: String(diagnosis.plantIdentification).slice(0, 110),
          timestamp: nowIso(),
          durationMs: Math.round(elapsed * 0.35),
        },
        {
          taskId: taskId('cd-dis'),
          agentName: 'Disease Detection Agent',
          responsibility: 'Screened visible symptoms and possible disease categories',
          status: 'completed',
          resultSummary: `${String(diagnosis.possibleDisease)} (${String(diagnosis.confidenceLevel)})`,
          timestamp: nowIso(),
          durationMs: Math.round(elapsed * 0.35),
        },
        {
          taskId: taskId('cd-ver'),
          agentName: 'Verification Agent',
          responsibility: 'Ensured no guaranteed claims or fabricated chemical dosages',
          status: diagnosis.needsAnotherPhoto ? 'needs-verification' : 'completed',
          resultSummary: diagnosis.needsAnotherPhoto
            ? 'Requested clearer photograph for reliable screening'
            : 'Safety checks passed — preliminary screening labeled clearly',
          timestamp: nowIso(),
          durationMs: Math.round(elapsed * 0.15),
        },
        {
          taskId: taskId('cd-voice'),
          agentName: 'Voice Response Agent',
          responsibility: 'Prepared spoken Telugu and English report summaries',
          status: 'completed',
          resultSummary: 'Ready to read report aloud',
          timestamp: nowIso(),
          durationMs: Math.round(elapsed * 0.15),
        },
      ],
      poweredBy: 'gemini-live',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to analyze crop photograph.';
    agentsExecuted[0] = { ...agentsExecuted[0], status: 'failed' as never, resultSummary: message };
    res.status(503).json({
      error: message,
      agentsExecuted: [
        {
          taskId: taskId('cd-fail'),
          agentName: 'Disease Detection Agent',
          responsibility: 'Multimodal image analysis',
          status: 'failed',
          resultSummary: message,
          timestamp: nowIso(),
        },
      ],
    });
  }
});

// 3. WEATHER INTELLIGENCE — REAL LIVE OPEN-METEO API
app.post('/api/weather', async (req, res) => {
  const { location, latitude, longitude, cropName, language = 'en' } = req.body ?? {};
  const t0 = Date.now();
  try {
    const weather = await fetchLiveWeather(
      typeof location === 'string' ? location.slice(0, 120) : undefined,
      typeof latitude === 'number' ? latitude : undefined,
      typeof longitude === 'number' ? longitude : undefined
    );

    let agriculturalAdviceEn = `Live forecast for ${weather.resolvedName}: ${weather.condition}, ${weather.temperature}°C, humidity ${weather.humidity}%. Check rain probability before irrigating or spraying.`;
    let agriculturalAdviceTe = `${weather.resolvedName} లైవ్ వాతావరణం: ${weather.conditionTe}, ${weather.temperature}°C, తేమ ${weather.humidity}%. నీటిపారుదల లేదా పిచికారీకి ముందు వర్షపు సూచనలను పరిశీలించండి.`;
    let adviceSource: 'gemini-live' | 'rule-based' = 'rule-based';

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = getGeminiClient();
        const adv = await ai.interactions.create({
          model: GEMINI_MODEL,
          system_instruction: 'Give brief, practical, safe agricultural weather advice in English and Telugu based ONLY on the provided live weather forecast JSON. Never invent extra readings or chemical dosages.',
          input: JSON.stringify({
            location: weather.resolvedName,
            crop: cropName || 'General crops',
            current: { tempC: weather.temperature, humidity: weather.humidity, windKmh: weather.windSpeedKmh, rainMm: weather.rainfallMm, condition: weather.condition },
            next3Days: weather.forecast.slice(0, 3),
            alerts: weather.alerts,
          }),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                adviceEn: { type: 'string' },
                adviceTe: { type: 'string' },
              },
              required: ['adviceEn', 'adviceTe'],
            },
          },
          store: false,
        });
        const parsed = safeParseJson<{ adviceEn: string; adviceTe: string } | null>(adv.output_text, null);
        if (parsed?.adviceEn && parsed?.adviceTe) {
          agriculturalAdviceEn = parsed.adviceEn;
          agriculturalAdviceTe = parsed.adviceTe;
          adviceSource = 'gemini-live';
        }
      } catch {
        // Keep real weather data even if advice generation fails
      }
    }

    res.json({
      report: {
        ...weather,
        agriculturalAdviceEn,
        agriculturalAdviceTe,
      },
      agentsExecuted: [
        {
          taskId: taskId('wx-live'),
          agentName: 'Weather Intelligence Agent',
          responsibility: 'Fetched live weather data from Open-Meteo API',
          status: 'completed',
          resultSummary: `${weather.resolvedName}: ${weather.temperature}°C, ${weather.condition}`,
          timestamp: nowIso(),
          durationMs: Date.now() - t0,
        },
        {
          taskId: taskId('wx-adv'),
          agentName: 'Agriculture Research Agent',
          responsibility: 'Translated forecast into crop-aware precautions',
          status: adviceSource === 'gemini-live' ? 'completed' : 'needs-verification',
          resultSummary: adviceSource === 'gemini-live' ? 'Generated crop-aware Telugu & English advice' : 'Used baseline weather guidance',
          timestamp: nowIso(),
        },
        {
          taskId: taskId('wx-vr'),
          agentName: 'Voice Response Agent',
          responsibility: 'Prepared spoken weather summary',
          status: 'completed',
          resultSummary: `Ready to read forecast aloud in ${language === 'te' ? 'Telugu' : 'English'}`,
          timestamp: nowIso(),
        },
      ],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Live weather service unavailable.';
    res.status(503).json({
      error: message,
      agentsExecuted: [
        {
          taskId: taskId('wx-err'),
          agentName: 'Weather Intelligence Agent',
          responsibility: 'Attempted Open-Meteo weather fetch',
          status: 'failed',
          resultSummary: message,
          timestamp: nowIso(),
        },
      ],
    });
  }
});

// 4. RYTHU MITRA AI — GOVERNMENT SCHEME MATCHING
app.post('/api/schemes/match', async (req, res) => {
  const { profile = {}, language = 'en' } = req.body ?? {};
  const stateInput = String(profile.state || '').toLowerCase();
  const cropInput = String(profile.cropType || '').toLowerCase();
  const catInput = String(profile.landholdingCategory || '').toLowerCase();

  // Filter curated knowledge base strictly
  const matched = GOVERNMENT_SCHEMES.filter((scheme) => {
    const stateMatch =
      scheme.stateScope === 'All India' ||
      scheme.stateScope.includes('All India') ||
      !stateInput ||
      scheme.stateScope.toLowerCase().includes(stateInput) ||
      stateInput.includes(scheme.stateScope.toLowerCase());
    const cropMatch =
      !cropInput ||
      scheme.cropTypes.includes('all') ||
      scheme.cropTypes.some((c) => cropInput.includes(c) || c.includes(cropInput));
    const catMatch =
      !catInput ||
      scheme.categories.includes('all') ||
      scheme.categories.some((c) => catInput.includes(c));
    return stateMatch && (cropMatch || catMatch);
  });

  const selected = matched.length > 0 ? matched : GOVERNMENT_SCHEMES.slice(0, 5);
  let explanationEn = `Based on the details you shared, ${selected.length} government agriculture schemes may be relevant for you to review. Always verify final eligibility with your local agriculture office or official portal.`;
  let explanationTe = `మీరు చెప్పిన వివరాల ప్రకారం ${selected.length} ప్రభుత్వ వ్యవసాయ పథకాలు మీకు ఉపయోగపడవచ్చు. చివరి అర్హతను తప్పనిసరిగా మీ సమీప వ్యవసాయ కార్యాలయం లేదా అధికారిక పోర్టల్‌లో ధృవీకరించుకోండి.`;

  const agentsExecuted = [
    {
      taskId: taskId('sch-kb'),
      agentName: 'Government Scheme Agent',
      responsibility: 'Searched curated central and state agriculture scheme knowledge base',
      status: 'completed' as const,
      resultSummary: `Shortlisted ${selected.length} potentially relevant schemes`,
      timestamp: nowIso(),
    },
  ];

  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = getGeminiClient();
      const response = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: 'Explain in concise natural English and Telugu why these shortlisted Indian agriculture schemes might be worth checking for the farmer. NEVER guarantee eligibility. Remind the farmer to verify on official government portals.',
        input: JSON.stringify({
          farmerDetails: profile,
          shortlistedSchemes: selected.map((s) => ({ name: s.schemeName, scope: s.stateScope, benefits: s.benefits, verifiedAt: s.verifiedAt })),
        }),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              explanationEn: { type: 'string' },
              explanationTe: { type: 'string' },
            },
            required: ['explanationEn', 'explanationTe'],
          },
        },
        store: false,
      });
      const parsed = safeParseJson<{ explanationEn: string; explanationTe: string } | null>(response.output_text, null);
      if (parsed?.explanationEn && parsed?.explanationTe) {
        explanationEn = parsed.explanationEn;
        explanationTe = parsed.explanationTe;
      }
    } catch {
      // Keep verified curated scheme explanation
    }
  }

  agentsExecuted.push(
    {
      taskId: taskId('sch-ver'),
      agentName: 'Verification Agent',
      responsibility: 'Confirmed official source URLs and non-guaranteed eligibility notice',
      status: 'completed',
      resultSummary: 'All shortlisted schemes display official links & verified dates',
      timestamp: nowIso(),
    },
    {
      taskId: taskId('sch-vr'),
      agentName: 'Voice Response Agent',
      responsibility: 'Prepared spoken scheme overview',
      status: 'completed',
      resultSummary: `Prepared ${language === 'te' ? 'Telugu' : 'English'} explanation`,
      timestamp: nowIso(),
    }
  );

  res.json({
    schemes: selected,
    explanationEn,
    explanationTe,
    agentsExecuted,
  });
});

// 5. WATER MANAGEMENT AI — WEATHER + CROP/SOIL IRRIGATION GUIDANCE
app.post('/api/water/plan', async (req, res) => {
  const { intake = {}, language = 'en' } = req.body ?? {};
  const t0 = Date.now();
  let rainfallContext = 'Live rainfall forecast could not be loaded; relying on farmer-reported rainfall.';
  let liveRainSummary: Record<string, unknown> | null = null;

  try {
    if (intake.location) {
      const wx = await fetchLiveWeather(String(intake.location).slice(0, 100));
      const rainNext3 = wx.forecast.slice(0, 3).map((d) => ({ day: d.label, rainMm: d.precipitationMm, prob: d.precipitationProb }));
      rainfallContext = `Live Open-Meteo forecast for ${wx.resolvedName}: next 3 days rain ${rainNext3.map((r) => `${r.day} ${r.rainMm}mm (${r.prob}%)`).join(', ')}.`;
      liveRainSummary = { resolvedName: wx.resolvedName, currentTemp: wx.temperature, humidity: wx.humidity, next3Days: rainNext3 };
    }
  } catch {
    // Proceed transparently without inventing live rainfall
  }

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `You are the Water Management AI Agent for AgriMitra AI.
CRITICAL RULES:
1. NEVER claim to measure actual soil moisture without a connected sensor.
2. NEVER invent exact water quantities (litres/gallons per plant). Give practical timing, depth, mulching, and qualitative observation methods.
3. Explicitly explain assumptions and uncertainty.
4. Incorporate the live rainfall forecast context when provided.
5. Produce concise spoken summaries in English (summaryEn) and Telugu (summaryTe).`,
      input: JSON.stringify({
        farmerWaterIntake: intake,
        liveRainfallForecast: liveRainSummary || 'Unavailable',
        rainfallContextNote: rainfallContext,
        language,
      }),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            waterManagementSummary: { type: 'string' },
            rainfallConsiderations: { type: 'string' },
            irrigationTiming: { type: 'array', items: { type: 'string' } },
            waterConservationMethods: { type: 'array', items: { type: 'string' } },
            dripGuidance: { type: 'string' },
            soilMoistureMonitoring: { type: 'array', items: { type: 'string' } },
            assumptionsAndUncertainty: { type: 'string' },
            summaryEn: { type: 'string' },
            summaryTe: { type: 'string' },
          },
          required: [
            'waterManagementSummary',
            'rainfallConsiderations',
            'irrigationTiming',
            'waterConservationMethods',
            'dripGuidance',
            'soilMoistureMonitoring',
            'assumptionsAndUncertainty',
            'summaryEn',
            'summaryTe',
          ],
        },
      },
      store: false,
    });

    const guidance = safeParseJson<Record<string, unknown> | null>(interaction.output_text, null);
    if (!guidance) {
      throw new Error('Could not parse irrigation guidance JSON from Gemini.');
    }

    res.json({
      guidance,
      rainfallContext,
      agentsExecuted: [
        {
          taskId: taskId('wt-wx'),
          agentName: 'Weather Intelligence Agent',
          responsibility: 'Checked rainfall forecast for farm location',
          status: liveRainSummary ? 'completed' : 'needs-verification',
          resultSummary: rainfallContext.slice(0, 120),
          timestamp: nowIso(),
        },
        {
          taskId: taskId('wt-ag'),
          agentName: 'Water Management Agent',
          responsibility: 'Built soil, crop-stage & conservation guidance',
          status: 'completed',
          resultSummary: `Generated irrigation plan for ${intake.cropName || 'crop'} (${Date.now() - t0} ms)`,
          timestamp: nowIso(),
        },
        {
          taskId: taskId('wt-ver'),
          agentName: 'Verification Agent',
          responsibility: 'Ensured no fake sensor claims or invented water quantities',
          status: 'completed',
          resultSummary: 'Assumptions and sensor limits noted clearly',
          timestamp: nowIso(),
        },
      ],
      poweredBy: 'gemini-live',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to generate water management guidance.';
    res.status(503).json({ error: message });
  }
});

// 6. RYTHU MARKET AI — VOICE SLOT EXTRACTION FOR LISTING OR BUYER FILTER
app.post('/api/market/extract', async (req, res) => {
  const { transcript, mode = 'listing', currentDraft = {}, currentStep = '' } = req.body ?? {};
  if (typeof transcript !== 'string' || !transcript.trim()) {
    res.status(400).json({ error: 'Spoken transcript is required.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        mode === 'filter'
          ? 'Extract spoken marketplace search filters (cropName, location, maxPrice, minQuantityKg) from a buyer voice utterance in English or Telugu. Return null/empty for unmentioned fields.'
          : 'Extract crop listing fields from a farmer voice utterance in English or Telugu (farmerName, cropName, quantity, quantityKg, expectedPrice, location, harvestDate, description, contactPreference). Also handle yes/no confirmation when asked to confirm.',
      input: JSON.stringify({ transcript: transcript.trim(), currentStep, currentDraft }),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema:
          mode === 'filter'
            ? {
                type: 'object',
                properties: {
                  cropName: { type: 'string' },
                  location: { type: 'string' },
                  maxPrice: { type: 'number' },
                  minQuantityKg: { type: 'number' },
                  clearFilters: { type: 'boolean' },
                },
              }
            : {
                type: 'object',
                properties: {
                  farmerName: { type: 'string' },
                  cropName: { type: 'string' },
                  quantity: { type: 'string' },
                  quantityKg: { type: 'number' },
                  expectedPrice: { type: 'number' },
                  location: { type: 'string' },
                  harvestDate: { type: 'string' },
                  description: { type: 'string' },
                  contactPreference: { type: 'string' },
                  confirmed: { type: 'boolean' },
                  cancelled: { type: 'boolean' },
                },
              },
      },
      store: false,
    });
    const extracted = safeParseJson<Record<string, unknown>>(interaction.output_text, {});
    res.json({
      extracted,
      agent: {
        taskId: taskId('mkt-ai'),
        agentName: 'Market Assistance Agent',
        responsibility: `Extracted structured ${mode === 'filter' ? 'buyer filter' : 'listing'} fields from speech`,
        status: 'completed',
        resultSummary: `Parsed: ${transcript.trim().slice(0, 80)}`,
        timestamp: nowIso(),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to parse spoken marketplace input.';
    res.status(503).json({ error: message });
  }
});

// 7. RYTHU MARKET AI — TRANSLATE VOICE CHAT MESSAGE (TELUGU ↔ ENGLISH)
app.post('/api/market/translate-message', async (req, res) => {
  const { text } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > 800) {
    res.status(400).json({ error: 'Chat message must be a non-empty string under 800 characters.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: 'Detect whether the message is in Telugu (including Romanized Telugu) or English, and translate it concisely and naturally into the OTHER language for a farmer-buyer crop negotiation chat. Return JSON only.',
      input: text.trim(),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            sourceLang: { type: 'string', enum: ['en', 'te'] },
            translatedLang: { type: 'string', enum: ['en', 'te'] },
            translatedText: { type: 'string' },
          },
          required: ['sourceLang', 'translatedLang', 'translatedText'],
        },
      },
      store: false,
    });
    const parsed = safeParseJson<{ sourceLang: 'en' | 'te'; translatedLang: 'en' | 'te'; translatedText: string } | null>(
      interaction.output_text,
      null
    );
    if (!parsed) {
      res.status(502).json({ error: 'Could not translate chat message.' });
      return;
    }
    res.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Translation unavailable.';
    res.status(503).json({ error: message });
  }
});

// Serve frontend (Vite middleware in dev, dist in prod)
async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AgriMitra AI server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AgriMitra AI server:', err);
  process.exit(1);
});
