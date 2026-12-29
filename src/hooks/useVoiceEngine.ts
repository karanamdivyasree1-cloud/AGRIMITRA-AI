import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language, VoiceState } from '../types';

export type MicPermissionState = 'granted' | 'prompt' | 'denied' | 'unsupported' | 'unknown';
export type MicTestResult = 'idle' | 'testing' | 'ok' | 'silent' | 'error';
export type SpeechRateOption = 0.8 | 1.0 | 1.2;

const VOICE_PREFS_KEY = 'agrimitra_voice_prefs_v1';

interface StoredVoicePrefs {
  speechRate: SpeechRateOption;
  voiceMuted: boolean;
  autoListenAfterReply: boolean;
}

function loadVoicePrefs(): StoredVoicePrefs {
  try {
    const raw = localStorage.getItem(VOICE_PREFS_KEY);
    if (!raw) {
      return { speechRate: 1.0, voiceMuted: false, autoListenAfterReply: false };
    }
    const parsed = JSON.parse(raw) as Partial<StoredVoicePrefs>;
    const validRate: SpeechRateOption =
      parsed.speechRate === 0.8 || parsed.speechRate === 1.2 ? parsed.speechRate : 1.0;
    return {
      speechRate: validRate,
      voiceMuted: Boolean(parsed.voiceMuted),
      autoListenAfterReply: Boolean(parsed.autoListenAfterReply),
    };
  } catch {
    return { speechRate: 1.0, voiceMuted: false, autoListenAfterReply: false };
  }
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function isMediaDevicesAvailable(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

function isSpeechSynthesisAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function useVoiceEngine(language: Language) {
  const initialPrefs = useRef<StoredVoicePrefs>(loadVoicePrefs());

  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [lastSpokenText, setLastSpokenText] = useState('');
  const [lastSpokenLang, setLastSpokenLang] = useState<Language>(language);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [micSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [mediaDevicesSupported] = useState<boolean>(() => isMediaDevicesAvailable());
  const [speechSynthesisSupported] = useState<boolean>(() => isSpeechSynthesisAvailable());
  const [isSecureContext] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.isSecureContext) : true
  );
  const [availableTeluguVoice, setAvailableTeluguVoice] = useState<boolean>(false);

  const [micPermissionStatus, setMicPermissionStatus] = useState<MicPermissionState>(() =>
    isMediaDevicesAvailable() ? 'unknown' : 'unsupported'
  );
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [micTestLevel, setMicTestLevel] = useState(0);
  const [micTestResult, setMicTestResult] = useState<MicTestResult>('idle');
  const [micTestMessage, setMicTestMessage] = useState<string | null>(null);

  const [speechRate, setSpeechRateState] = useState<SpeechRateOption>(initialPrefs.current.speechRate);
  const [voiceMuted, setVoiceMuted] = useState<boolean>(initialPrefs.current.voiceMuted);
  const [autoListenAfterReply, setAutoListenAfterReply] = useState<boolean>(
    initialPrefs.current.autoListenAfterReply
  );

  const [waveformLevels, setWaveformLevels] = useState<number[]>(() => Array(18).fill(0.18));

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const testTimerRef = useRef<number | null>(null);
  const onResultRef = useRef<((transcript: string) => void) | null>(null);
  const isMountedRef = useRef(true);
  const languageRef = useRef<Language>(language);
  const speechRateRef = useRef<SpeechRateOption>(speechRate);
  const voiceMutedRef = useRef<boolean>(voiceMuted);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    speechRateRef.current = speechRate;
    voiceMutedRef.current = voiceMuted;
    try {
      localStorage.setItem(
        VOICE_PREFS_KEY,
        JSON.stringify({ speechRate, voiceMuted, autoListenAfterReply })
      );
    } catch {
      // ignore storage errors
    }
  }, [speechRate, voiceMuted, autoListenAfterReply]);

  // Monitor available TTS voices (especially Telugu)
  useEffect(() => {
    if (!isSpeechSynthesisAvailable()) return;

    const checkVoices = () => {
      if (!isMountedRef.current) return;
      const voices = window.speechSynthesis.getVoices();
      const hasTe = voices.some((v) => v.lang.toLowerCase().startsWith('te'));
      setAvailableTeluguVoice(hasTe);
    };

    checkVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', checkVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', checkVoices);
    };
  }, []);

  // Track live microphone permission status via Permissions API
  const refreshMicPermission = useCallback(async (): Promise<MicPermissionState> => {
    if (!isMediaDevicesAvailable()) {
      if (isMountedRef.current) setMicPermissionStatus('unsupported');
      return 'unsupported';
    }
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
      return 'unknown';
    }
    try {
      const status = await navigator.permissions.query({
        name: 'microphone' as PermissionName,
      });
      const mapped: MicPermissionState =
        status.state === 'granted' || status.state === 'prompt' || status.state === 'denied'
          ? status.state
          : 'unknown';
      if (isMountedRef.current) setMicPermissionStatus(mapped);
      return mapped;
    } catch {
      // Safari / older browsers may throw on 'microphone' permission query
      return 'unknown';
    }
  }, []);

  useEffect(() => {
    let permStatus: PermissionStatus | null = null;
    let active = true;

    async function subscribe() {
      if (!isMediaDevicesAvailable() || !navigator.permissions?.query) return;
      try {
        permStatus = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        if (!active || !isMountedRef.current) return;
        const apply = () => {
          if (!isMountedRef.current || !permStatus) return;
          if (
            permStatus.state === 'granted' ||
            permStatus.state === 'prompt' ||
            permStatus.state === 'denied'
          ) {
            setMicPermissionStatus(permStatus.state);
          }
        };
        apply();
        permStatus.onchange = apply;
      } catch {
        // unsupported permission query
      }
    }

    subscribe();
    return () => {
      active = false;
      if (permStatus) permStatus.onchange = null;
    };
  }, []);

  const stopAudioMeter = useCallback(() => {
    if (testTimerRef.current !== null) {
      window.clearTimeout(testTimerRef.current);
      testTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (isMountedRef.current) {
      setIsTestingMic(false);
      setWaveformLevels(Array(18).fill(0.16));
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (isSpeechSynthesisAvailable()) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already stopped
    }
    recognitionRef.current = null;
    setIsListening(false);
    setInterimTranscript('');
    setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
  }, []);

  // Explicit preflight microphone permission & 2.5s live sound test.
  // Always releases the MediaStream cleanly so SpeechRecognition never conflicts.
  const requestMicPermission = useCallback(
    async (withSoundTest = true): Promise<boolean> => {
      const lang = languageRef.current;
      stopSpeaking();
      if (recognitionRef.current) {
        stopListening();
      }
      stopAudioMeter();
      setMicTestMessage(null);
      setMicTestLevel(0);

      if (!isMediaDevicesAvailable()) {
        setMicPermissionStatus('unsupported');
        setMicTestResult('error');
        setMicTestMessage(
          lang === 'te'
            ? 'ఈ బ్రౌజర్‌లో మైక్రోఫోన్ యాక్సెస్ అందుబాటులో లేదు.'
            : 'Microphone access API is unavailable in this browser.'
        );
        return false;
      }

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setMicTestResult('error');
        setMicTestMessage(
          lang === 'te'
            ? 'మైక్రోఫోన్ పనిచేయడానికి సురక్షిత HTTPS కనెక్షన్ అవసరం.'
            : 'Microphone access requires a secure HTTPS connection.'
        );
        return false;
      }

      setIsTestingMic(withSoundTest);
      setMicTestResult('testing');

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!isMountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return true;
        }
        setMicPermissionStatus('granted');
        setErrorMessage(null);

        if (!withSoundTest) {
          stream.getTracks().forEach((t) => t.stop());
          setIsTestingMic(false);
          setMicTestResult('ok');
          setMicTestMessage(
            lang === 'te'
              ? 'మైక్రోఫోన్ అనుమతి మంజూరు చేయబడింది! మీరు ఇప్పుడు మాట్లాడవచ్చు.'
              : 'Microphone permission granted! You can start speaking now.'
          );
          return true;
        }

        mediaStreamRef.current = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => undefined);
        }

        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        let peakLevel = 0;

        const tick = () => {
          if (!isMountedRef.current || !audioCtxRef.current) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          const bars: number[] = [];
          for (let i = 0; i < 18; i++) {
            const val = data[i % data.length] / 255;
            sum += val;
            bars.push(Math.max(0.16, Math.min(1, val * 1.45 + 0.1)));
          }
          const avgPct = Math.min(100, Math.round((sum / 18) * 180));
          if (avgPct > peakLevel) peakLevel = avgPct;
          setMicTestLevel(avgPct);
          setWaveformLevels(bars);
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();

        testTimerRef.current = window.setTimeout(() => {
          stopAudioMeter();
          if (!isMountedRef.current) return;
          setMicTestLevel(peakLevel);
          if (peakLevel >= 8) {
            setMicTestResult('ok');
            setMicTestMessage(
              languageRef.current === 'te'
                ? `మైక్రోఫోన్ బాగా పనిచేస్తోంది (పీక్ స్థాయి: ${peakLevel}%).`
                : `Microphone is working clearly (peak level: ${peakLevel}%).`
            );
          } else {
            setMicTestResult('silent');
            setMicTestMessage(
              languageRef.current === 'te'
                ? 'మైక్రోఫోన్ కనెక్ట్ అయింది, కానీ శబ్దం వినిపించలేదు. మైక్‌కు దగ్గరగా మాట్లాడి మళ్లీ పరీక్షించండి.'
                : 'Microphone connected, but very little audio was detected. Speak closer and retry.'
            );
          }
        }, 2500);

        return true;
      } catch (err) {
        stopAudioMeter();
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setMicPermissionStatus('denied');
          setMicTestResult('error');
          setMicTestMessage(
            lang === 'te'
              ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ చిరునామా బార్‌లోని లాక్ చిహ్నాన్ని నొక్కి మైక్రోఫోన్‌ను Allow చేయండి.'
              : 'Microphone permission was blocked. Click the lock icon in your browser address bar and set Microphone to Allow.'
          );
          setErrorMessage(
            lang === 'te'
              ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి మైక్ సెట్టింగ్స్‌లో అనుమతించండి.'
              : 'Microphone permission denied. Please allow microphone access in browser settings.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setMicTestResult('error');
          setMicTestMessage(
            lang === 'te'
              ? 'మీ పరికరంలో మైక్రోఫోన్ కనుగొనబడలేదు. హెడ్‌సెట్ లేదా మైక్ కనెక్ట్ చేయండి.'
              : 'No microphone device was found. Please connect a microphone or headset.'
          );
        } else {
          setMicTestResult('error');
          setMicTestMessage(
            lang === 'te'
              ? `మైక్రోఫోన్ పరీక్ష విఫలమైంది (${errName || 'unknown'}). దయచేసి మళ్లీ ప్రయత్నించండి.`
              : `Could not access microphone (${errName || 'unknown error'}). Please check if another app is using it.`
          );
        }
        return false;
      }
    },
    [stopAudioMeter, stopListening, stopSpeaking]
  );

  const speak = useCallback(
    (text: string, langOverride?: Language, onEnd?: () => void) => {
      if (!text.trim()) return;
      const targetLang = langOverride || languageRef.current;
      setLastSpokenText(text);
      setLastSpokenLang(targetLang);

      if (voiceMutedRef.current) {
        setIsSpeaking(false);
        setVoiceState('completed');
        return;
      }

      if (!isSpeechSynthesisAvailable()) {
        setVoiceState('completed');
        onEnd?.();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLang === 'te' ? 'te-IN' : 'en-IN';
      const baseRate = targetLang === 'te' ? 0.94 : 0.98;
      utterance.rate = Math.max(0.65, Math.min(1.4, baseRate * speechRateRef.current));
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLang === 'te' ? 'te' : 'en-in')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLang === 'te' ? 'hi' : 'en'));
      if (preferred) {
        utterance.voice = preferred;
      }

      utterance.onstart = () => {
        if (!isMountedRef.current) return;
        setIsSpeaking(true);
        setVoiceState('speaking');
      };
      utterance.onend = () => {
        if (!isMountedRef.current) return;
        setIsSpeaking(false);
        setVoiceState('completed');
        onEnd?.();
      };
      utterance.onerror = () => {
        if (!isMountedRef.current) return;
        setIsSpeaking(false);
        setVoiceState('idle');
      };

      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const repeatLast = useCallback(() => {
    if (lastSpokenText) {
      if (voiceMutedRef.current) {
        voiceMutedRef.current = false;
        setVoiceMuted(false);
      }
      speak(lastSpokenText, lastSpokenLang);
    }
  }, [lastSpokenLang, lastSpokenText, speak]);

  const setSpeechRate = useCallback((rate: SpeechRateOption) => {
    setSpeechRateState(rate);
  }, []);

  const toggleMute = useCallback(() => {
    setVoiceMuted((prev) => {
      const next = !prev;
      if (next && isSpeechSynthesisAvailable()) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        setVoiceState((s) => (s === 'speaking' ? 'idle' : s));
      }
      return next;
    });
  }, []);

  const toggleAutoListen = useCallback(() => {
    setAutoListenAfterReply((prev) => !prev);
  }, []);

  const startListening = useCallback(
    (onFinalTranscript: (transcript: string) => void, langOverride?: Language) => {
      const activeLang = langOverride || languageRef.current;
      setErrorMessage(null);
      setIsPaused(false);
      stopSpeaking();
      // Ensure any active microphone test stream is completely released before SpeechRecognition starts
      stopAudioMeter();

      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        const msg =
          activeLang === 'te'
            ? 'ఈ బ్రౌజర్‌లో వాయిస్ రికగ్నిషన్ అందుబాటులో లేదు. దయచేసి Google Chrome లేదా Microsoft Edge ఉపయోగించండి, లేదా డెమో వాయిస్ ఆదేశాలను ఎంచుకోండి.'
            : 'Speech recognition is not supported in this browser. Please use Google Chrome or Edge, or tap a Demo Voice Command below.';
        setErrorMessage(msg);
        setVoiceState('error');
        setIsListening(false);
        return;
      }

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setErrorMessage(
          activeLang === 'te'
            ? 'మైక్రోఫోన్ పనిచేయడానికి సురక్షిత HTTPS కనెక్షన్ అవసరం.'
            : 'Microphone requires a secure HTTPS connection to listen.'
        );
        setVoiceState('error');
        setIsListening(false);
        return;
      }

      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }

      onResultRef.current = onFinalTranscript;
      const recognition = new Ctor();
      recognition.lang = activeLang === 'te' ? 'te-IN' : 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let finalCaptured = '';

      recognition.onstart = () => {
        if (!isMountedRef.current) return;
        setIsListening(true);
        setVoiceState('listening');
        setInterimTranscript('');
        setMicPermissionStatus((prev) => (prev === 'unknown' || prev === 'prompt' ? 'granted' : prev));
      };

      recognition.onresult = (event) => {
        if (!isMountedRef.current) return;
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalCaptured += piece;
          } else {
            interim += piece;
          }
        }
        setInterimTranscript(interim || finalCaptured);
      };

      recognition.onerror = (event) => {
        if (!isMountedRef.current) return;
        setIsListening(false);
        const curLang = languageRef.current;

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicPermissionStatus('denied');
          setErrorMessage(
            curLang === 'te'
              ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. మైక్ చెక్ తెరిచి అనుమతించే విధానాన్ని చూడండి.'
              : 'Microphone permission was blocked. Open Mic Check to allow microphone access and retry.'
          );
          setVoiceState('error');
        } else if (event.error === 'audio-capture') {
          setErrorMessage(
            curLang === 'te'
              ? 'మైక్రోఫోన్ హార్డ్‌వేర్ అందుబాటులో లేదు లేదా మరొక యాప్‌లో ఉపయోగంలో ఉంది.'
              : 'No working microphone found, or another app is currently using it. Check Mic Settings and retry.'
          );
          setVoiceState('error');
        } else if (event.error === 'network') {
          setErrorMessage(
            curLang === 'te'
              ? 'వాయిస్ రికగ్నిషన్ నెట్‌వర్క్ లోపం. ఇంటర్నెట్ కనెక్షన్ పరిశీలించి మళ్లీ ప్రయత్నించండి.'
              : 'Voice service network issue. Check your internet connection or use the Demo Voice Commands.'
          );
          setVoiceState('error');
        } else if (event.error === 'language-not-supported') {
          setErrorMessage(
            curLang === 'te'
              ? 'ఈ బ్రౌజర్‌లో తెలుగు వాయిస్ రికగ్నిషన్ అందుబాటులో లేదు. ఇంగ్లీష్‌లో మాట్లాడండి లేదా డెమో ఆదేశాలను ఉపయోగించండి.'
              : 'Selected voice language is not supported by this browser. Try English or tap a Demo Voice Command.'
          );
          setVoiceState('error');
        } else if (event.error === 'no-speech') {
          setErrorMessage(
            curLang === 'te'
              ? 'మాట వినిపించలేదు. మైక్రోఫోన్ బటన్ నొక్కి స్పష్టంగా మాట్లాడండి.'
              : 'No speech was detected. Tap the microphone button and speak clearly.'
          );
          setVoiceState('idle');
        } else if (event.error === 'aborted') {
          setVoiceState('idle');
        } else {
          setErrorMessage(
            curLang === 'te'
              ? `వాయిస్ సేవ లోపం (${event.error}). దయచేసి మళ్లీ ప్రయత్నించండి.`
              : `Voice recognition issue (${event.error}). Please retry.`
          );
          setVoiceState('error');
        }
      };

      recognition.onend = () => {
        if (!isMountedRef.current) return;
        setIsListening(false);
        setInterimTranscript('');
        const cleaned = finalCaptured.trim();
        if (cleaned) {
          setLastTranscript(cleaned);
          setVoiceState('understanding');
          onResultRef.current?.(cleaned);
        } else {
          setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        setIsListening(false);
        setVoiceState('error');
        setErrorMessage(
          activeLang === 'te'
            ? 'మైక్రోఫోన్ ప్రారంభించలేకపోయాము. ఒక క్షణం ఆగి మళ్లీ ప్రయత్నించండి.'
            : 'Could not start the microphone. Please wait a moment and tap retry.'
        );
      }
    },
    [stopAudioMeter, stopSpeaking]
  );

  const pauseListening = useCallback(() => {
    setIsPaused(true);
    stopListening();
  }, [stopListening]);

  const resumeListening = useCallback(
    (onFinalTranscript: (transcript: string) => void) => {
      setIsPaused(false);
      startListening(onFinalTranscript);
    },
    [startListening]
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      if (isSpeechSynthesisAvailable()) {
        window.speechSynthesis.cancel();
      }
      stopAudioMeter();
    };
  }, [stopAudioMeter]);

  return {
    voiceState,
    setVoiceState,
    isListening,
    isSpeaking,
    isPaused,
    interimTranscript,
    lastTranscript,
    lastSpokenText,
    errorMessage,
    setErrorMessage,
    micSupported,
    mediaDevicesSupported,
    speechSynthesisSupported,
    isSecureContext,
    availableTeluguVoice,
    micPermissionStatus,
    isTestingMic,
    micTestLevel,
    micTestResult,
    micTestMessage,
    refreshMicPermission,
    requestMicPermission,
    speechRate,
    setSpeechRate,
    voiceMuted,
    toggleMute,
    autoListenAfterReply,
    toggleAutoListen,
    waveformLevels,
    startListening,
    stopListening,
    pauseListening,
    resumeListening,
    speak,
    stopSpeaking,
    repeatLast,
  };
}
