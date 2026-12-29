import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Mic,
  RefreshCw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { AgentLog, CropDoctorIntake, CropScanReport, Language } from '../../types';
import { ResilientImage } from '../ResilientImage';

interface AgriDoctorModuleProps {
  language: Language;
  scans: CropScanReport[];
  isListening: boolean;
  onStartVoiceStep: (callback: (spoken: string) => void) => void;
  onStopListening: () => void;
  onSpeak: (text: string, lang?: Language, onEnd?: () => void) => void;
  onSaveScan: (scan: CropScanReport) => void;
  onLogAgents: (logs: AgentLog[]) => void;
  userId: string;
}

const CROP_PRESETS: Array<{ label: string; labelTe: string; data: CropDoctorIntake }> = [
  { label: 'Tomato', labelTe: 'టమాటా', data: { cropName: 'Tomato', location: 'Mangalagiri, Guntur', growthStage: 'Flowering / early fruiting', symptoms: 'Small yellow spots on lower leaves', onsetTime: '4 days ago' } },
  { label: 'Paddy', labelTe: 'వరి', data: { cropName: 'Paddy (Rice)', location: 'Tenali, Guntur', growthStage: 'Active tillering', symptoms: 'Pale yellowing tips with brown flecks', onsetTime: '6 days ago' } },
  { label: 'Chilli', labelTe: 'మిరప', data: { cropName: 'Green Chilli', location: 'Guntur Rural', growthStage: 'Flowering / fruit set', symptoms: 'Mild upward curling of young leaves', onsetTime: '5 days ago' } },
  { label: 'Cotton', labelTe: 'పత్తి', data: { cropName: 'Cotton', location: 'Warangal, Telangana', growthStage: 'Early boll formation', symptoms: 'Pale dry specks along leaf edges', onsetTime: '3 days ago' } },
  { label: 'Groundnut', labelTe: 'వేరుశెనగ', data: { cropName: 'Groundnut', location: 'Anantapur, AP', growthStage: 'Pegging start', symptoms: 'Small circular brown leaf spots', onsetTime: '5 days ago' } },
];

const QUESTIONS: Array<{
  key: keyof CropDoctorIntake;
  labelEn: string;
  labelTe: string;
  promptEn: string;
  promptTe: string;
  demoAnswer: string;
}> = [
  { key: 'cropName', labelEn: 'Crop name', labelTe: 'పంట పేరు', promptEn: 'What crop are you growing?', promptTe: 'మీరు ఏ పంట పండిస్తున్నారు?', demoAnswer: 'Tomato' },
  { key: 'location', labelEn: 'Farm location', labelTe: 'పొలం ప్రాంతం', promptEn: 'Where is your farm located?', promptTe: 'మీ పొలం ఏ ప్రాంతంలో ఉంది?', demoAnswer: 'Mangalagiri, Guntur' },
  { key: 'growthStage', labelEn: 'Growth stage', labelTe: 'పెరుగుదల దశ', promptEn: 'What growth stage is the crop in?', promptTe: 'పంట ప్రస్తుతం ఏ దశలో ఉంది?', demoAnswer: 'Flowering stage' },
  { key: 'symptoms', labelEn: 'Visible symptoms', labelTe: 'కనిపిస్తున్న లక్షణాలు', promptEn: 'What symptoms have you noticed?', promptTe: 'మీరు ఏ లక్షణాలు గమనించారు?', demoAnswer: 'Yellow spots on lower leaves' },
  { key: 'onsetTime', labelEn: 'When symptoms began', labelTe: 'లక్షణాలు ఎప్పుడు మొదలయ్యాయి', promptEn: 'When did the symptoms begin?', promptTe: 'ఈ లక్షణాలు ఎప్పుడు ప్రారంభమయ్యాయి?', demoAnswer: 'Four days ago' },
];

export function AgriDoctorModule({
  language,
  scans,
  isListening,
  onStartVoiceStep,
  onStopListening,
  onSpeak,
  onSaveScan,
  onLogAgents,
  userId,
}: AgriDoctorModuleProps) {
  const te = language === 'te';
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedImage, setSelectedImage] = useState<{ dataUrl: string; mimeType: string; name: string } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [intake, setIntake] = useState<CropDoctorIntake>({
    cropName: '',
    location: '',
    growthStage: '',
    symptoms: '',
    onsetTime: '',
  });
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<CropScanReport | null>(scans[0] || null);

  const handleFileChange = (file: File | undefined) => {
    setImageError(null);
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setImageError(te ? 'JPG, JPEG, PNG లేదా WEBP ఫోటో మాత్రమే ఎంచుకోండి.' : 'Please select a JPG, JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setImageError(te ? 'ఫోటో పరిమాణం 6 MB లోపు ఉండాలి.' : 'Image must be smaller than 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedImage({ dataUrl: reader.result, mimeType: file.type, name: file.name });
        onSpeak(
          te
            ? 'పంట ఫోటో అప్‌లోడ్ చేయబడింది. ఇప్పుడు పంట పేరు మరియు లక్షణాలను మాట్లాడి చెప్పండి.'
            : 'Crop photo selected. Now answer the spoken questions starting with what crop you are growing.',
          language
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const askAndCaptureStep = (idx: number) => {
    const q = QUESTIONS[idx];
    setActiveStepIdx(idx);
    onSpeak(te ? q.promptTe : q.promptEn, language, () => {
      onStartVoiceStep((spoken) => {
        setIntake((prev) => ({ ...prev, [q.key]: spoken }));
        setActiveStepIdx(null);
      });
    });
  };

  const captureDirectWithoutPrompt = (idx: number) => {
    const q = QUESTIONS[idx];
    setActiveStepIdx(idx);
    onStartVoiceStep((spoken) => {
      setIntake((prev) => ({ ...prev, [q.key]: spoken }));
      setActiveStepIdx(null);
    });
  };

  const handleAnalyze = async () => {
    setAnalysisError(null);
    if (!selectedImage) {
      setAnalysisError(te ? 'దయచేసి ముందు పంట ఫోటోను తీయండి లేదా అప్‌లోడ్ చేయండి.' : 'Please capture or upload a crop photograph first.');
      return;
    }
    if (!consentGiven) {
      setAnalysisError(
        te
          ? 'ఫోటోను AI విశ్లేషణ కోసం పంపే ముందు దయచేసి అనుమతి టిక్ చేయండి.'
          : 'Please confirm permission before sending your crop photograph to the AI service.'
      );
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch('/api/crop-doctor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: selectedImage.dataUrl,
          mimeType: selectedImage.mimeType,
          intake,
          language,
        }),
      });
      const data = await res.json();
      if (data.agentsExecuted) {
        onLogAgents(data.agentsExecuted);
      }
      if (!res.ok) {
        throw new Error(data.error || 'Crop Doctor analysis failed.');
      }
      const newScan: CropScanReport = {
        scanId: `SCAN-${Date.now()}`,
        userId,
        cropName: intake.cropName || data.diagnosis?.plantIdentification || 'Crop Photo',
        imageUrl: selectedImage.dataUrl,
        location: intake.location || 'Not specified',
        growthStage: intake.growthStage || 'Not specified',
        symptoms: intake.symptoms || 'Observed visually in photograph',
        onsetTime: intake.onsetTime || 'Not specified',
        diagnosis: data.diagnosis,
        createdAt: new Date().toISOString(),
        isDemo: false,
      };
      onSaveScan(newScan);
      setActiveReport(newScan);
      onSpeak(te ? newScan.diagnosis.summaryTe : newScan.diagnosis.summaryEn, language);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to analyze crop photograph.';
      setAnalysisError(msg);
      onSpeak(msg, 'en');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#166534]">
          {te ? 'మాడ్యూల్ 02 · మల్టీమోడల్ పంట పరిశీలన' : 'Module 02 · Smart Crop Doctor'}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a2917]">
          {te ? 'అగ్రిడాక్టర్ AI' : 'AgriDoctor AI'}
        </h1>
        <p className="mt-1 text-sm text-[#3f5a49]">
          {te
            ? 'పంట ఫోటో తీసి, మాటల ద్వారా వివరాలు చెప్పి ప్రాథమిక ఆరోగ్య నివేదిక పొందండి.'
            : 'Capture or upload a crop photograph and speak your observations for a cautious preliminary screening report.'}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Photo + Voice Intake */}
        <div className="lg:col-span-5 space-y-5">
          {/* Hidden file inputs for Camera & Gallery (zero text typing) */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />

          <div className="bg-white border border-[#dceee0] rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0a2917]">
              {te ? '01. పంట ఫోటోను తీయండి లేదా అప్‌లోడ్ చేయండి' : '01. Crop Photograph'}
            </h2>

            {selectedImage ? (
              <div className="relative rounded-xl overflow-hidden border border-[#d1edd6] bg-[#f4faf5]">
                <img src={selectedImage.dataUrl} alt="Selected crop preview" className="w-full h-56 object-cover" />
                <div className="p-3 bg-white flex items-center justify-between gap-2 border-t border-[#ebf4ec]">
                  <span className="text-xs text-[#3f5a49] truncate">{selectedImage.name}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#14532d] bg-[#f4faf5] rounded-lg hover:bg-[#e7f6ea] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{te ? 'మార్చు' : 'Replace'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedImage(null)}
                      aria-label="Remove image"
                      className="p-1.5 text-[#991b1b] bg-[#fef2f2] rounded-lg hover:bg-[#fee2e2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-xl bg-[#f4faf5] hover:bg-[#e7f6ea] border border-dashed border-[#a5d2ac] text-[#14532d] transition-colors cursor-pointer"
                >
                  <Camera className="w-6 h-6" />
                  <span className="text-xs font-semibold">{te ? 'కెమెరాతో తీయండి' : 'Take Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-xl bg-[#f4faf5] hover:bg-[#e7f6ea] border border-dashed border-[#a5d2ac] text-[#14532d] transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-6 h-6" />
                  <span className="text-xs font-semibold">{te ? 'గ్యాలరీ నుండి' : 'Upload Photo'}</span>
                </button>
              </div>
            )}

            <p className="text-[11px] text-[#4b6352]">
              {te ? 'మద్దతు ఉన్నవి: JPG, JPEG, PNG, WEBP (6 MB వరకు)' : 'Supported: JPG, JPEG, PNG, WEBP (max 6 MB)'}
            </p>
            {imageError && <p className="text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg p-2.5">{imageError}</p>}
          </div>

          {/* Read-only Voice-Collected Information Cards */}
          <div className="bg-white border border-[#dceee0] rounded-2xl p-5 space-y-3">
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#0a2917]">
                {te ? '02. మాటలతో వివరాలు (టైపింగ్ లేదు)' : '02. Voice-Collected Details'}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#4b6352] mr-1">
                  {te ? 'డెమో పంట:' : 'Demo crop:'}
                </span>
                {CROP_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setIntake(preset.data)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      intake.cropName === preset.data.cropName
                        ? 'bg-[#14532d] text-white border-[#14532d]'
                        : 'bg-[#f4faf5] text-[#14532d] border-[#dceee0] hover:bg-[#e7f6ea]'
                    }`}
                  >
                    {te ? preset.labelTe : preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {QUESTIONS.map((q, idx) => {
                const value = intake[q.key];
                const active = activeStepIdx === idx && isListening;
                return (
                  <div
                    key={q.key}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      active ? 'bg-[#e7f6ea] border-[#15803d]' : 'bg-[#f8faf8] border-[#e1efe3]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-[#4b6352]">{te ? q.labelTe : q.labelEn}</p>
                      <p className={`text-xs mt-0.5 truncate ${value ? 'font-semibold text-[#0a2917]' : 'text-[#6a8171]'}`}>
                        {value || (te ? q.promptTe : q.promptEn)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => (active ? onStopListening() : value ? captureDirectWithoutPrompt(idx) : askAndCaptureStep(idx))}
                        aria-label={`Speak ${q.labelEn}`}
                        className={`p-2 rounded-lg text-white cursor-pointer transition-colors ${
                          active ? 'bg-[#15803d]' : 'bg-[#14532d] hover:bg-[#166534]'
                        }`}
                      >
                        {active ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Privacy Permission Gate */}
            <label className="flex items-start gap-2.5 pt-2 text-xs text-[#365140] cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 accent-[#14532d] w-4 h-4 rounded"
              />
              <span>
                {te
                  ? 'ప్రాథమిక AI విశ్లేషణ కోసం నా పంట ఫోటోను మరియు మాట్లాడిన వివరాలను బ్యాకెండ్ AI సేవకు పంపడానికి నేను అనుమతిస్తున్నాను.'
                  : 'I agree to send this crop photograph and spoken details to the backend Gemini AI service for preliminary screening.'}
              </span>
            </label>

            {analysisError && (
              <p className="text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg p-3">
                {analysisError}
              </p>
            )}

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="w-full py-3 px-4 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[46px]"
            >
              {analyzing
                ? te ? 'Gemini AI ఫోటోను పరిశీలిస్తోంది...' : 'Analyzing photograph with Gemini AI...'
                : te ? 'ప్రాథమిక పంట నివేదిక పొందండి' : 'Generate Preliminary Report'}
            </button>
          </div>
        </div>

        {/* Right: Report Display + History */}
        <div className="lg:col-span-7 space-y-5">
          {activeReport ? (
            <div className="bg-white border border-[#dceee0] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#ebf4ec]">
                <div>
                  <p className="text-xs font-medium text-[#4b6352]">
                    {activeReport.isDemo ? 'DEMO DATA · ' : ''}
                    {activeReport.cropName} · {new Date(activeReport.createdAt).toLocaleDateString('en-IN')}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#0a2917]">
                    {activeReport.diagnosis.possibleDisease}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#a16207]">
                    {te ? 'విశ్వాస స్థాయి: ' : 'Confidence: '}
                    {activeReport.diagnosis.confidenceLevel} · {activeReport.diagnosis.diseaseCategory}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSpeak(te ? activeReport.diagnosis.summaryTe : activeReport.diagnosis.summaryEn, language)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#fef9c3] hover:bg-[#fde047] text-[#113b22] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{te ? 'నివేదిక చదివి వినిపించు' : 'Read Summary Aloud'}</span>
                </button>
              </div>

              <div className="grid sm:grid-cols-12 gap-4 items-start">
                <div className="sm:col-span-4 rounded-xl overflow-hidden border border-[#e1efe3]">
                  <ResilientImage
                    src={activeReport.imageUrl}
                    alt={activeReport.cropName}
                    className="w-full h-36 object-cover"
                    fallbackTitle={activeReport.cropName}
                  />
                </div>
                <div className="sm:col-span-8 space-y-2 text-sm">
                  <p>
                    <span className="font-semibold text-[#113b22]">{te ? 'మొక్క గుర్తింపు: ' : 'Plant Identification: '}</span>
                    <span className="text-[#3f5a49]">{activeReport.diagnosis.plantIdentification}</span>
                  </p>
                  <p>
                    <span className="font-semibold text-[#113b22]">{te ? 'కనిపించే లక్షణాలు: ' : 'Visible Characteristics: '}</span>
                    <span className="text-[#3f5a49]">{activeReport.diagnosis.visibleCharacteristics}</span>
                  </p>
                  <p className="text-xs text-[#4b6352]">
                    {activeReport.diagnosis.uncertaintyExplanation}
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-[#f4faf5] rounded-xl p-4 border border-[#e1efe3]">
                  <h3 className="text-xs font-bold text-[#14532d] mb-2">
                    {te ? 'సురక్షిత సంరక్షణ సూచనలు' : 'Safe Crop-Care Recommendations'}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#2f4938]">
                    {activeReport.diagnosis.safeRecommendations.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d] shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#fffbeb] rounded-xl p-4 border border-[#fde68a]">
                  <h3 className="text-xs font-bold text-[#92400e] mb-2">
                    {te ? 'ప్రత్యామ్నాయ అవకాశాలు & హెచ్చరికలు' : 'Alternatives & Warnings'}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#78350f]">
                    {activeReport.diagnosis.alternativePossibilities.map((a, i) => (
                      <li key={i}>• {a}</li>
                    ))}
                    {activeReport.diagnosis.warnings.map((w, i) => (
                      <li key={`w-${i}`} className="flex items-start gap-1.5 font-medium pt-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className="text-xs text-[#365140] pt-3 border-t border-[#ebf4ec]">
                <span className="font-semibold text-[#113b22]">{te ? 'నిపుణుల సలహా ఎప్పుడు తీసుకోవాలి: ' : 'When to contact an expert: '}</span>
                {activeReport.diagnosis.expertConsultAdvice}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#dceee0] rounded-2xl p-12 text-center">
              <p className="text-sm font-semibold text-[#113b22]">
                {te ? 'ఇంకా పంట నివేదిక లేదు' : 'No crop report selected'}
              </p>
              <p className="mt-1 text-xs text-[#4b6352]">
                {te ? 'పంట ఫోటోను అప్‌లోడ్ చేసి విశ్లేషణ ప్రారంభించండి.' : 'Upload a crop photograph and speak your observations to generate a screening report.'}
              </p>
            </div>
          )}

          {/* Saved Scan History across Multiple Crops */}
          {scans.length > 0 && (
            <div className="bg-white border border-[#dceee0] rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-[#0a2917]">
                  {te ? 'సేవ్ చేసిన పంట నివేదికలు (అన్ని పంటలు)' : 'Sample & Saved Crop Reports'}
                </h3>
                <span className="text-xs text-[#4b6352] tabular-nums">
                  {scans.length} {te ? 'పంటలు' : 'crops'}
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {scans.map((scan) => {
                  const selected = activeReport?.scanId === scan.scanId;
                  return (
                    <button
                      key={scan.scanId}
                      type="button"
                      onClick={() => setActiveReport(scan)}
                      className={`text-left rounded-xl p-2.5 border flex items-center gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#e7f6ea] border-[#15803d]'
                          : 'bg-[#f8faf8] border-[#e1efe3] hover:bg-[#f4faf5]'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-[#dceee0]">
                        <ResilientImage
                          src={scan.imageUrl}
                          alt={scan.cropName}
                          className="w-full h-full object-cover"
                          fallbackTitle={scan.cropName}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#0a2917] truncate">{scan.cropName}</p>
                        <p className="text-[11px] text-[#3f5a49] truncate">
                          {scan.diagnosis.possibleDisease}
                        </p>
                        <p className="text-[10px] text-[#4b6352] mt-0.5 truncate">
                          {scan.isDemo ? 'DEMO DATA · ' : ''}
                          {scan.location}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
