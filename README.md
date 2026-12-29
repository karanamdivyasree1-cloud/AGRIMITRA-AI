# AgriMitra AI

**Smart Farming. Better Decisions. Better Future.**

AgriMitra AI is a voice-first, multi-agent smart farming platform designed for Indian farmers in **Telugu** and **English**. All core farmer workflows—navigation, translation, crop screening intake, marketplace listings, government scheme matching, weather checks, and irrigation planning—operate through speech with zero typing boxes.

## Key Modules

1. **Multi Voice AI Assistant** — Telugu/English speech recognition, bidirectional translation, spoken replies, live microphone waveform, context-aware follow-up, and voice navigation.
2. **AgriDoctor AI** — Camera or gallery crop photo upload (JPG/PNG/WEBP validation, consent gate), 5-step voice-guided intake, and multimodal Gemini screening reports with cautious uncertainty notes.
3. **Rythu Market AI** — Voice-guided crop listing wizard with spoken confirmation before publishing, voice-filtered buyer browsing, spoken offers, and verbal accept/reject/reply workflows. Expected prices are clearly labeled as farmer-entered.
4. **Rythu Mitra AI** — Curated Indian, Andhra Pradesh, and Telangana government scheme knowledge base with voice intake, official links, verified dates, and non-guaranteed eligibility guidance.
5. **Weather Intelligence** — Real live forecasts via the Open-Meteo API with spoken village/city search and browser Geolocation support, plus alerts and crop-aware precautions.
6. **Water Management AI** — Combines spoken crop/soil/water observations with live rainfall forecasts for practical irrigation timing, drip guidance, and soil hand-test monitoring.

## Architecture & Persistence

- **Frontend**: React 19 + Vite + Tailwind CSS v4 + Web Speech API + Web Speech Synthesis + Web Audio API waveform.
- **Backend**: Express (`server.ts`) powering the 11-agent Gemini Interactions API orchestrator (`gemini-helium`) and Open-Meteo live weather proxy.
- **Persistence**: Uses browser `localStorage` with clearly labeled `DEMO DATA` fixtures (Firebase setup was declined during provisioning; you can optionally connect Firebase later if you want multi-device cloud auth & Firestore sync).

## Environment Setup

Configure `GEMINI_API_KEY` in your runtime environment (`.env` locally or **Settings > Secrets** in AI Studio). No API keys are exposed to the browser.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in **Google Chrome** or **Microsoft Edge** for best Telugu & English Web Speech API support.

## Hackathon Demo Flow

1. Open **Multi Voice AI** and tap a demo utterance such as `"Naaku tomato pantalo samasya undi."` (or speak into the microphone).
2. Switch language to **Telugu** (`"Change language to Telugu"`) and hear natural spoken feedback.
3. Open **AgriDoctor AI**, upload a tomato leaf photo, fill voice answers, accept AI screening permission, and generate a preliminary report.
4. Open **Rythu Market AI → Post by Voice**, load or speak a 500 kg tomato listing, hear the confirmation summary, and publish.
5. Check **Weather Intelligence** for live Vijayawada/Guntur forecasts, or use **Use My Location**.
6. Open **Admin Monitor** to inspect the 11-agent execution trace and flag outputs for review.
