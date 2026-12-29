import { AlertTriangle, CloudRain, Droplets, LocateFixed, Mic, Square, Volume2, Wind } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEMO_WEATHER_FALLBACK } from '../../data/demoData';
import type { AgentLog, Language, WeatherReport } from '../../types';

interface WeatherModuleProps {
  language: Language;
  defaultLocation: string;
  cropName: string;
  isListening: boolean;
  onStartVoiceStep: (callback: (spoken: string) => void) => void;
  onStopListening: () => void;
  onSpeak: (text: string, lang?: Language) => void;
  onSaveWeather: (report: WeatherReport) => void;
  onLogAgents: (logs: AgentLog[]) => void;
}

const PRESET_CITIES = ['Vijayawada', 'Guntur', 'Tirupati', 'Warangal', 'Hyderabad', 'Kurnool'];

export function WeatherModule({
  language,
  defaultLocation,
  cropName,
  isListening,
  onStartVoiceStep,
  onStopListening,
  onSpeak,
  onSaveWeather,
  onLogAgents,
}: WeatherModuleProps) {
  const te = language === 'te';
  const [report, setReport] = useState<WeatherReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listeningCity, setListeningCity] = useState(false);

  const fetchWeather = async (payload: { location?: string; latitude?: number; longitude?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, cropName, language }),
      });
      const data = await res.json();
      if (data.agentsExecuted) onLogAgents(data.agentsExecuted);
      if (!res.ok) throw new Error(data.error || 'Weather service unavailable');
      setReport(data.report);
      onSaveWeather(data.report);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch live weather.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather({ location: defaultLocation || 'Vijayawada' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError(te ? 'ఈ బ్రౌజర్‌లో GPS లొకేషన్ అందుబాటులో లేదు.' : 'Geolocation is not supported by your browser.');
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchWeather({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      },
      () => {
        setLoading(false);
        setError(te ? 'లొకేషన్ అనుమతి నిరాకరించబడింది. మీ గ్రామం పేరు మాట్లాడండి.' : 'Location permission denied. Tap Speak Village / City instead.');
      },
      { timeout: 8000 }
    );
  };

  const handleSpeakCity = () => {
    setListeningCity(true);
    onStartVoiceStep((spoken) => {
      setListeningCity(false);
      if (spoken.toLowerCase().includes('current location') || spoken.toLowerCase().includes('my location')) {
        handleUseGps();
      } else {
        fetchWeather({ location: spoken });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#166534]">
            {te ? 'మాడ్యూల్ 05 · లైవ్ Open-Meteo వాతావరణం' : 'Module 05 · Smart Weather Agent'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a2917]">
            {te ? 'వాతావరణ సమాచారం' : 'Weather Intelligence'}
          </h1>
          <p className="mt-1 text-sm text-[#3f5a49]">
            {te
              ? 'మీ గ్రామం పేరు చెప్పండి లేదా GPS లొకేషన్ ఉపయోగించి లైవ్ వాతావరణం తెలుసుకోండి.'
              : 'Speak your village or city name, or use browser GPS for live Open-Meteo forecasts and crop advice.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={listeningCity && isListening ? onStopListening : handleSpeakCity}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0 ${
              listeningCity && isListening ? 'bg-[#15803d]' : 'bg-[#14532d] hover:bg-[#166534]'
            }`}
          >
            {listeningCity && isListening ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{te ? 'గ్రామం పేరు మాట్లాడండి' : 'Speak City / Village'}</span>
          </button>
          <button
            type="button"
            onClick={handleUseGps}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#cfe5d2] text-[#113b22] text-xs font-semibold hover:bg-[#f4faf5] cursor-pointer whitespace-nowrap shrink-0"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{te ? 'నా ప్రస్తుత ప్రాంతం' : 'Use My Location'}</span>
          </button>
        </div>
      </div>

      {/* Quick voice-free city chips */}
      <div className="flex flex-wrap items-center gap-2">
        {PRESET_CITIES.map((city) => (
          <button
            key={city}
            type="button"
            onClick={() => fetchWeather({ location: city })}
            className="px-3.5 py-1.5 rounded-lg bg-white border border-[#dceee0] hover:bg-[#e7f6ea] text-xs font-medium text-[#14532d] cursor-pointer whitespace-nowrap shrink-0"
          >
            {city}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-[#fef2f2] border border-[#fecaca] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#991b1b]">{error}</p>
          <button
            type="button"
            onClick={() => setReport(DEMO_WEATHER_FALLBACK)}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#fca5a5] text-xs font-semibold text-[#991b1b] cursor-pointer"
          >
            Show DEMO DATA sample
          </button>
        </div>
      )}

      {loading && (
        <div className="bg-white border border-[#dceee0] rounded-2xl p-10 text-center text-sm text-[#4b6352]">
          {te ? 'లైవ్ వాతావరణ సమాచారం తీసుకుంటోంది...' : 'Fetching live Open-Meteo weather forecast...'}
        </div>
      )}

      {!loading && report && (
        <div className="space-y-5">
          {report.alerts.length > 0 && (
            <div className="bg-[#fffbeb] border border-[#fde68a] rounded-2xl p-4 space-y-1.5">
              {report.alerts.map((alert, i) => (
                <p key={i} className="text-xs font-semibold text-[#92400e] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{alert}</span>
                </p>
              ))}
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 bg-[#113b22] text-white rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#bbf7d0]">
                  {report.source === 'demo-data' ? 'DEMO DATA · ' : 'Open-Meteo Live · '}
                  {report.resolvedName}
                </p>
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-5xl font-bold tabular-nums">{report.temperature}°C</span>
                  <span className="text-base text-[#fef08a]">{te ? report.conditionTe : report.condition}</span>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-white/15 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-1 text-[#bbf7d0]">
                    <Droplets className="w-3.5 h-3.5" />
                    <span>{te ? 'తేమ' : 'Humidity'}</span>
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums">{report.humidity}%</p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[#bbf7d0]">
                    <CloudRain className="w-3.5 h-3.5" />
                    <span>{te ? 'వర్షం' : 'Rainfall'}</span>
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums">{report.rainfallMm} mm</p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[#bbf7d0]">
                    <Wind className="w-3.5 h-3.5" />
                    <span>{te ? 'గాలి' : 'Wind'}</span>
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums">{report.windSpeedKmh} km/h</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#dceee0] rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-[#0a2917]">
                    {te ? 'పంట ఆధారిత వాతావరణ సలహా' : 'Agricultural Guidance'}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      onSpeak(
                        te
                          ? `${report.resolvedName} లో ఉష్ణోగ్రత ${report.temperature} డిగ్రీలు, ${report.conditionTe}. ${report.agriculturalAdviceTe}`
                          : `In ${report.resolvedName}, it is currently ${report.temperature} degrees Celsius and ${report.condition}. ${report.agriculturalAdviceEn}`,
                        language
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#fef9c3] hover:bg-[#fde047] text-[#113b22] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{te ? 'వాతావరణం చదువు' : 'Speak Forecast'}</span>
                  </button>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#2f4938]">
                  {te ? report.agriculturalAdviceTe : report.agriculturalAdviceEn}
                </p>
              </div>

              <div className="pt-4 border-t border-[#ebf4ec] grid grid-cols-2 sm:grid-cols-5 gap-3">
                {report.forecast.map((day) => (
                  <div key={day.date} className="bg-[#f4faf5] rounded-xl p-3 border border-[#e1efe3]">
                    <p className="text-[11px] font-semibold text-[#14532d]">{day.label}</p>
                    <p className="text-sm font-bold text-[#0a2917] mt-1 tabular-nums">
                      {day.tempMax}° / <span className="text-[#4b6352] font-normal">{day.tempMin}°</span>
                    </p>
                    <p className="text-[11px] text-[#3f5a49] mt-0.5 truncate">{te ? day.conditionTe : day.condition}</p>
                    <p className="text-[11px] text-[#166534] font-medium mt-1 tabular-nums">
                      Rain {day.precipitationProb}% · {day.precipitationMm}mm
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
